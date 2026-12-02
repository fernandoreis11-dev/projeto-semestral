import 'dart:convert';

import 'package:bem_estar/api_service.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

const weatherBody = '''
{
  "current": {"temperature_2m": 24.5, "relative_humidity_2m": 70},
  "daily": {"uv_index_max": [5.5]}
}
''';

const holidaysBody = '''
[{"date": "2026-12-25", "name": "Natal", "type": "national"}]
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

ApiService buildApi({bool failFirst = false}) {
  var attempts = 0;
  return ApiService(
    client: MockClient((request) async {
      final url = request.url.toString();
      if (failFirst) {
        attempts++;
        if (attempts <= 3) {
          return http.Response('{"error":"unavailable"}', 503);
        }
      }
      if (url.contains('open-meteo')) {
        return http.Response(weatherBody, 200,
            headers: <String, String>{'content-type': 'application/json'});
      }
      if (url.contains('brasilapi')) {
        return http.Response(holidaysBody, 200,
            headers: <String, String>{'content-type': 'application/json'});
      }
      if (url.contains('viacep')) {
        return http.Response(addressBody, 200,
            headers: <String, String>{'content-type': 'application/json'});
      }
      return http.Response('{}', 404);
    }),
  );
}

Future<void> settle(WidgetTester tester) async {
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 200));
}

void main() {
  setUp(() {
    tester_view();
  });

  testWidgets('mostra as três telas e preserva o cuidado ao navegar',
      (tester) async {
    final api = buildApi();
    await tester.pumpWidget(BemEstarApp(api: api));
    await settle(tester);

    expect(find.text('Bem-estar começa hoje'), findsOneWidget);
    expect(find.text('24.5 °C'), findsOneWidget);
    expect(find.text('Beber água ao longo do dia'), findsOneWidget);

    await tester.tap(find.text('Novo'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).first, 'Tomoar um café');
    await tester.tap(find.text('Adicionar cuidado'));
    await tester.pumpAndSettle();

    expect(find.text('Tomoar um café'), findsOneWidget);

    await tester.tap(find.text('Minha rotina'));
    await tester.pumpAndSettle();
    expect(find.text('Feriados do ano'), findsOneWidget);
    expect(find.text('Natal'), findsOneWidget);

    await tester.tap(find.text('Explorar'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Consultar CEP'));
    await settle(tester);
    expect(find.text('Praça da Sé'), findsOneWidget);
    expect(find.text('São Paulo - SP'), findsOneWidget);

    await tester.tap(find.text('Início'));
    await tester.pumpAndSettle();
    expect(find.text('Tomoar um café'), findsOneWidget);

    api.dispose();
  });

  testWidgets('mostra a mensagem de falha e recupera ao tentar de novo',
      (tester) async {
    final api = buildApi(failFirst: true);
    await tester.pumpWidget(BemEstarApp(api: api));
    await settle(tester);

    expect(find.textContaining('Open-Meteo'), findsOneWidget);

    await tester.tap(find.byTooltip('Atualizar clima'));
    await settle(tester);
    expect(find.text('24.5 °C'), findsOneWidget);

    api.dispose();
  });

  testWidgets('CEP inválido é avisado antes da consulta', (tester) async {
    final api = buildApi();
    await tester.pumpWidget(BemEstarApp(api: api));
    await settle(tester);

    await tester.tap(find.text('Explorar'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).first, '12');
    await tester.tap(find.text('Consultar CEP'));
    await settle(tester);

    expect(find.textContaining('8 números'), findsOneWidget);

    api.dispose();
  });

  testWidgets('o diálogo cancelado não adiciona cuidado', (tester) async {
    final api = buildApi();
    await tester.pumpWidget(BemEstarApp(api: api));
    await settle(tester);

    final before = find.text('Beber água ao longo do dia');
    expect(before, findsOneWidget);

    await tester.tap(find.text('Novo'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Cancelar'));
    await tester.pumpAndSettle();

    expect(find.text('Beber água ao longo do dia'), findsOneWidget);
    expect(find.text('Novo cuidado'), findsNothing);

    api.dispose();
  });
}

void tester_view() {
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  binding.window.physicalSizeTestValue = const Size(1200, 2600);
  binding.window.devicePixelRatioTestValue = 1.0;
  addTearDown(binding.window.clearPhysicalSizeTestValue);
  addTearDown(binding.window.clearDevicePixelRatioTestValue);
}
