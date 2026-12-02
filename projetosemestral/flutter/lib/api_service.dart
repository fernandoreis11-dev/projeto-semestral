import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

/// Anexa um ouvinte de erro imediato em [future].
///
/// Sem isso, uma falha que chega antes de o widget começar a escutar o
/// futuro é reportada como erro não tratado.
void observe<T>(Future<T> future) {
  unawaited(
    future.then<void>(
      (_) {},
      onError: (Object error, StackTrace stack) {},
    ),
  );
}

class ApiException implements Exception {
  const ApiException(this.message);

  final String message;

  @override
  String toString() => message;
}

class Weather {
  const Weather({
    required this.temperature,
    required this.humidity,
    required this.uvIndex,
  });

  final double temperature;
  final int humidity;
  final double uvIndex;
}

class Holiday {
  const Holiday({
    required this.date,
    required this.name,
    required this.type,
  });

  final DateTime date;
  final String name;
  final String type;
}

class Address {
  const Address({
    required this.cep,
    required this.street,
    required this.district,
    required this.city,
    required this.state,
  });

  final String cep;
  final String street;
  final String district;
  final String city;
  final String state;
}

/// Camada de acesso às APIs públicas usadas pelo protótipo.
///
/// Todas as chamadas têm tempo limite e devolvem [ApiException] com a fonte
/// identificada, para que a tela mostre uma mensagem útil.
class ApiService {
  ApiService({
    http.Client? client,
    Duration timeout = const Duration(seconds: 12),
  })  : _client = client ?? http.Client(),
        _timeout = timeout;

  final http.Client _client;
  final Duration _timeout;

  static const String _weatherUrl =
      'https://api.open-meteo.com/v1/forecast'
      '?latitude=-23.55&longitude=-46.63'
      '&current=temperature_2m,relative_humidity_2m'
      '&daily=uv_index_max'
      '&timezone=America%2FSao_Paulo';

  Future<dynamic> _get(String url, String source) async {
    try {
      final response = await _client.get(Uri.parse(url)).timeout(_timeout);
      if (response.statusCode != 200) {
        throw ApiException(
          'Não foi possível consultar $source. Tente novamente em instantes.',
        );
      }
      return jsonDecode(utf8.decode(response.bodyBytes));
    } on TimeoutException {
      throw ApiException('Tempo esgotado ao consultar $source.');
    } on http.ClientException {
      throw ApiException(
        'Não foi possível consultar $source. Verifique a conexão.',
      );
    } on FormatException {
      throw ApiException('Resposta inválida de $source.');
    }
  }

  Future<Weather> weather() async {
    final data = await _get(_weatherUrl, 'Open-Meteo');
    if (data is! Map<String, dynamic>) {
      throw ApiException('Resposta inesperada do Open-Meteo.');
    }
    final current = data['current'];
    if (current is! Map<String, dynamic> ||
        current['temperature_2m'] is! num ||
        current['relative_humidity_2m'] is! num) {
      throw ApiException('Não foi possível ler os dados de clima.');
    }

    double uv = 0;
    final daily = data['daily'];
    if (daily is Map<String, dynamic> && daily['uv_index_max'] is List) {
      final values = daily['uv_index_max'] as List;
      if (values.isNotEmpty && values.first is num) {
        uv = (values.first as num).toDouble();
      }
    }

    return Weather(
      temperature: (current['temperature_2m'] as num).toDouble(),
      humidity: (current['relative_humidity_2m'] as num).round(),
      uvIndex: uv,
    );
  }

  Future<List<Holiday>> holidays(int year) async {
    final data = await _get(
      'https://brasilapi.com.br/api/feriados/v1/$year',
      'BrasilAPI',
    );
    if (data is! List) {
      throw ApiException('Resposta inesperada da BrasilAPI.');
    }

    final result = <Holiday>[];
    for (final item in data) {
      if (item is! Map<String, dynamic>) continue;
      final rawDate = item['date'];
      final name = item['name'];
      if (rawDate is! String || name is! String) continue;
      final date = DateTime.tryParse(rawDate);
      if (date == null) continue;
      result.add(
        Holiday(
          date: date,
          name: name,
          type: item['type'] is String ? item['type'] as String : 'national',
        ),
      );
    }
    return result;
  }

  static String normalizeCep(String value) =>
      value.replaceAll(RegExp(r'\D'), '');

  Future<Address> address(String cep) async {
    final digits = normalizeCep(cep);
    if (digits.length != 8) {
      throw ApiException('Informe um CEP com 8 números.');
    }

    final data = await _get(
      'https://viacep.com.br/ws/$digits/json/',
      'ViaCEP',
    );
    if (data is! Map<String, dynamic>) {
      throw ApiException('Resposta inesperada do ViaCEP.');
    }
    if (data['erro'] == true || data['erro'] == 'true') {
      throw ApiException('CEP não encontrado no ViaCEP. Confira os números.');
    }
    if (data['localidade'] is! String || data['uf'] is! String) {
      throw ApiException('O ViaCEP não devolveu a localidade deste CEP.');
    }

    return Address(
      cep: digits,
      street: data['logradouro'] is String ? data['logradouro'] as String : '',
      district: data['bairro'] is String ? data['bairro'] as String : '',
      city: data['localidade'] as String,
      state: data['uf'] as String,
    );
  }

  void dispose() => _client.close();
}
