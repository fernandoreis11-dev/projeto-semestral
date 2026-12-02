import 'dart:convert';

import 'package:bem_estar/api_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

http.Client stubClient(
  int Function(String url) status,
  String Function(String url) body,
) {
  return MockClient((request) async {
    final url = request.url.toString();
    return http.Response(
      body(url),
      status(url),
      headers: <String, String>{'content-type': 'application/json'},
    );
  });
}

http.Client okClient(String Function(String url) body) =>
    stubClient((_) => 200, body);

void main() {
  const weatherBody = '''
{
  "current": {"temperature_2m": 27.4, "relative_humidity_2m": 61},
  "daily": {"uv_index_max": [7.2, 6.1]}
}
''';

  const holidaysBody = '''
[
  {"date": "2026-01-01", "name": "Confraternização mundial", "type": "national"},
  {"date": "2026-12-25", "name": "Natal", "type": "national"}
]
''';

  const addressBody = '''
{
  "cep": "01001-000",
  "logradouro": "Praça da Sé",
  "bairro": "Sé",
  "localidade": "São Paulo",
  "uf": "SP"
}
''';

  group('weather', () {
    test('lê temperatura, umidade e índice UV', () async {
      final api = ApiService(client: okClient((_) => weatherBody));
      final weather = await api.weather();
      expect(weather.temperature, 27.4);
      expect(weather.humidity, 61);
      expect(weather.uvIndex, 7.2);
      api.dispose();
    });

    test('falha com mensagem da fonte quando o status não é 200', () async {
      final api = ApiService(
        client: stubClient((_) => 503, (_) => weatherBody),
      );
      await expectLater(
        api.weather(),
        throwsA(
          isA<ApiException>().having(
            (error) => error.message,
            'message',
            contains('Open-Meteo'),
          ),
        ),
      );
      api.dispose();
    });

    test('falha quando o clima vem sem temperatura', () async {
      final api = ApiService(
        client: okClient((_) => '{"current":{"relative_humidity_2m":61}}'),
      );
      await expectLater(
        api.weather(),
        throwsA(isA<ApiException>().having(
          (error) => error.message,
          'message',
          contains('clima'),
        )),
      );
      api.dispose();
    });
  });

  group('holidays', () {
    test('converte a lista da BrasilAPI', () async {
      final api = ApiService(client: okClient((_) => holidaysBody));
      final holidays = await api.holidays(2026);
      expect(holidays, hasLength(2));
      expect(holidays.first.name, 'Confraternização mundial');
      expect(holidays.last.date, DateTime.parse('2026-12-25'));
      api.dispose();
    });

    test('falha quando a resposta não é uma lista', () async {
      final api = ApiService(client: okClient((_) => '{"erro":true}'));
      await expectLater(
        api.holidays(2026),
        throwsA(isA<ApiException>().having(
          (error) => error.message,
          'message',
          contains('BrasilAPI'),
        )),
      );
      api.dispose();
    });
  });

  group('address', () {
    test('consulta o ViaCEP com CEP formatado', () async {
      final api = ApiService(client: okClient((_) => addressBody));
      final address = await api.address('01001-000');
      expect(address.street, 'Praça da Sé');
      expect(address.city, 'São Paulo');
      expect(address.state, 'SP');
      api.dispose();
    });

    test('exige 8 números antes de chamar a API', () async {
      var called = false;
      final api = ApiService(
        client: MockClient((request) async {
          called = true;
          return http.Response('{}', 200);
        }),
      );
      await expectLater(
        api.address('123'),
        throwsA(isA<ApiException>().having(
          (error) => error.message,
          'message',
          contains('8 números'),
        )),
      );
      expect(called, isFalse);
      api.dispose();
    });

    test('avisa quando o CEP não existe', () async {
      final api = ApiService(
        client: okClient((_) => '{"erro":"true"}'),
      );
      await expectLater(
        api.address('99999999'),
        throwsA(isA<ApiException>().having(
          (error) => error.message,
          'message',
          contains('não encontrado'),
        )),
      );
      api.dispose();
    });

    test('falha quando a resposta não é JSON', () async {
      final api = ApiService(client: okClient((_) => 'not json'));
      await expectLater(
        api.address('01001000'),
        throwsA(isA<ApiException>()),
      );
      api.dispose();
    });
  });

  test('normalizeCep remove tudo que não é número', () {
    expect(ApiService.normalizeCep('01.001-000 '), '01001000');
    expect(ApiService.normalizeCep('abc'), '');
  });

  test('jsonDecode do corpo de exemplo é válido', () {
    expect(jsonDecode(addressBody)['logradouro'], 'Praça da Sé');
  });
}
