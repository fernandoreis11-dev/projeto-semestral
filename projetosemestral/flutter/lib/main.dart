import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import 'package:bem_estar/api_service.dart';

void main() {
  runApp(const BemEstarApp());
}

class CareTask {
  CareTask({
    required this.title,
    required this.time,
    required this.category,
    this.done = false,
  });

  final String title;
  final String time;
  final String category;
  bool done;
}

class BemEstarApp extends StatefulWidget {
  const BemEstarApp({super.key, this.api});

  final ApiService? api;

  @override
  State<BemEstarApp> createState() => _BemEstarAppState();
}

class _BemEstarAppState extends State<BemEstarApp> {
  late final ApiService _api = widget.api ?? ApiService();

  int _tab = 0;

  final List<CareTask> _tasks = <CareTask>[
    CareTask(
      title: 'Beber água ao longo do dia',
      time: '08:00',
      category: 'Hidratação',
    ),
    CareTask(
      title: 'Fazer uma pausa de 10 minutos',
      time: '10:30',
      category: 'Bem-estar',
    ),
    CareTask(
      title: 'Caminhar depois do almoço',
      time: '13:00',
      category: 'Saúde',
    ),
    CareTask(
      title: 'Desligar as telas antes de dormir',
      time: '22:00',
      category: 'Bem-estar',
    ),
  ];

  Future<Weather>? _weather;
  Future<List<Holiday>>? _holidays;
  Future<Address>? _address;

  @override
  void initState() {
    super.initState();
    _reloadWeather();
    _reloadHolidays();
  }

  void _reloadWeather() {
    final future = _api.weather();
    observe(future);
    setState(() => _weather = future);
  }

  void _reloadHolidays() {
    final future = _api.holidays(DateTime.now().year);
    observe(future);
    setState(() => _holidays = future);
  }

  void _searchCep(String cep) {
    final future = _api.address(cep);
    observe(future);
    setState(() => _address = future);
  }

  Future<void> _addTask() async {
    final task = await showDialog<CareTask>(
      context: context,
      builder: (context) => const NewCareDialog(),
    );
    if (task == null) return;
    setState(() => _tasks.add(task));
  }

  void _toggle(int index) {
    setState(() {
      final task = _tasks[index];
      task.done = !task.done;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Bem Estar',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF2F6F52)),
        scaffoldBackgroundColor: Colors.white,
        textTheme: const TextTheme(
          titleLarge: TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      home: Scaffold(
        body: SafeArea(
          child: IndexedStack(
            index: _tab,
            children: <Widget>[
              HomeScreen(
                weather: _weather,
                tasks: _tasks,
                onAdd: _addTask,
                onToggle: _toggle,
                onRetry: _reloadWeather,
              ),
              RoutineScreen(
                holidays: _holidays,
                onRetry: _reloadHolidays,
                onAdd: _addTask,
              ),
              ExploreScreen(
                address: _address,
                onSearch: _searchCep,
              ),
            ],
          ),
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: _tab,
          onDestinationSelected: (index) => setState(() => _tab = index),
          destinations: const <NavigationDestination>[
            NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home),
              label: 'Início',
            ),
            NavigationDestination(
              icon: Icon(Icons.calendar_month_outlined),
              selectedIcon: Icon(Icons.calendar_month),
              label: 'Minha rotina',
            ),
            NavigationDestination(
              icon: Icon(Icons.explore_outlined),
              selectedIcon: Icon(Icons.explore),
              label: 'Explorar',
            ),
          ],
        ),
      ),
    );
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    required this.weather,
    required this.tasks,
    required this.onAdd,
    required this.onToggle,
    required this.onRetry,
  });

  final Future<Weather>? weather;
  final List<CareTask> tasks;
  final VoidCallback onAdd;
  final ValueChanged<int> onToggle;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final pending = tasks.where((task) => !task.done).length;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
      children: <Widget>[
        const WireframeHeading(
          eyebrow: 'UM DIA DE CADA VEZ',
          title: 'Bem-estar começa hoje',
          subtitle: 'Acompanhe clima, rotina e cuidados do seu dia.',
        ),
        WireframeCard(
          title: 'Como está lá fora',
          action: IconButton(
            onPressed: onRetry,
            tooltip: 'Atualizar clima',
            icon: const Icon(Icons.refresh),
          ),
          child: FutureBuilder<Weather>(
            future: weather,
            builder: (context, snapshot) {
              if (snapshot.connectionState != ConnectionState.done) {
                return const _LoadingLine();
              }
              if (snapshot.hasError) {
                return Text('${snapshot.error}');
              }
              final data = snapshot.data;
              if (data == null) {
                return const Text('Sem dados de clima agora.');
              }
              return Row(
                children: <Widget>[
                  Expanded(
                    child: _Metric(
                      label: 'Temperatura',
                      value: '${data.temperature.toStringAsFixed(1)} °C',
                    ),
                  ),
                  Expanded(
                    child: _Metric(
                      label: 'Umidade',
                      value: '${data.humidity}%',
                    ),
                  ),
                  Expanded(
                    child: _Metric(
                      label: 'Índice UV',
                      value: data.uvIndex.toStringAsFixed(1),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
        WireframeCard(
          title: 'Resumo do dia',
          child: Row(
            children: <Widget>[
              Expanded(
                child: _Metric(label: 'Pendentes', value: '$pending'),
              ),
              Expanded(
                child: _Metric(
                  label: 'Concluídos',
                  value: '${tasks.length - pending}',
                ),
              ),
              Expanded(
                child: _Metric(label: 'Total', value: '${tasks.length}'),
              ),
            ],
          ),
        ),
        WireframeCard(
          title: 'Meus cuidados',
          action: FilledButton.icon(
            onPressed: onAdd,
            icon: const Icon(Icons.add),
            label: const Text('Novo'),
          ),
          child: tasks.isEmpty
              ? const Text('Nenhum cuidado cadastrado ainda.')
              : Column(
                  children: <Widget>[
                    for (var i = 0; i < tasks.length; i++)
                      TaskTile(
                        task: tasks[i],
                        onToggle: () => onToggle(i),
                      ),
                  ],
                ),
        ),
      ],
    );
  }
}

class RoutineScreen extends StatelessWidget {
  const RoutineScreen({
    super.key,
    required this.holidays,
    required this.onRetry,
    required this.onAdd,
  });

  final Future<List<Holiday>>? holidays;
  final VoidCallback onRetry;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
      children: <Widget>[
        const WireframeHeading(
          eyebrow: 'PLANEJE COM ANTECEDÊNCIA',
          title: 'Minha rotina',
          subtitle: 'Feriados nacionais ajudam a organizar a semana.',
        ),
        WireframeCard(
          title: 'Feriados do ano',
          action: Row(
            children: <Widget>[
              IconButton(
                onPressed: onRetry,
                tooltip: 'Atualizar feriados',
                icon: const Icon(Icons.refresh),
              ),
              IconButton(
                onPressed: onAdd,
                tooltip: 'Novo cuidado',
                icon: const Icon(Icons.add),
              ),
            ],
          ),
          child: FutureBuilder<List<Holiday>>(
            future: holidays,
            builder: (context, snapshot) {
              if (snapshot.connectionState != ConnectionState.done) {
                return const _LoadingLine();
              }
              if (snapshot.hasError) {
                return Text('${snapshot.error}');
              }
              final data = snapshot.data;
              if (data == null || data.isEmpty) {
                return const Text('Nenhum feriado encontrado.');
              }
              final formatter = DateFormat('dd/MM/yyyy');
              return Column(
                children: <Widget>[
                  for (final holiday in data.take(8))
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.event_outlined),
                      title: Text(holiday.name),
                      subtitle: Text(
                        '${formatter.format(holiday.date)} · ${holiday.type}',
                      ),
                    ),
                ],
              );
            },
          ),
        ),
        const WireframeCard(
          title: 'Dica de cuidado',
          child: Text(
            'Reserve um momento do dia para respirar, desacelerar e se ouvir.',
          ),
        ),
      ],
    );
  }
}

class ExploreScreen extends StatefulWidget {
  const ExploreScreen({
    super.key,
    required this.address,
    required this.onSearch,
  });

  final Future<Address>? address;
  final ValueChanged<String> onSearch;

  @override
  State<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends State<ExploreScreen> {
  final TextEditingController _controller =
      TextEditingController(text: '01001-000');

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
      children: <Widget>[
        const WireframeHeading(
          eyebrow: 'ONDE VOCÊ ESTÁ',
          title: 'Explorar',
          subtitle: 'Consulte um endereço pelo CEP.',
        ),
        WireframeCard(
          title: 'Buscar por CEP',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              TextField(
                controller: _controller,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'CEP',
                  hintText: '00000-000',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              FilledButton.icon(
                onPressed: () => widget.onSearch(_controller.text),
                icon: const Icon(Icons.search),
                label: const Text('Consultar CEP'),
              ),
              const SizedBox(height: 16),
              FutureBuilder<Address>(
                future: widget.address,
                builder: (context, snapshot) {
                  if (widget.address == null) {
                    return const Text('Digite um CEP e toque em consultar.');
                  }
                  if (snapshot.connectionState != ConnectionState.done) {
                    return const _LoadingLine();
                  }
                  if (snapshot.hasError) {
                    return Text('${snapshot.error}');
                  }
                  final data = snapshot.data;
                  if (data == null) {
                    return const Text('Digite um CEP e toque em consultar.');
                  }
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        data.street.isEmpty ? 'Sem logradouro' : data.street,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      if (data.district.isNotEmpty) Text('Bairro ${data.district}'),
                      Text('${data.city} - ${data.state}'),
                      Text('CEP ${data.cep}'),
                    ],
                  );
                },
              ),
            ],
          ),
        ),
        const WireframeCard(
          title: 'Contatos de emergência',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Text('SAMU: 192'),
              Text('Bombeiros: 193'),
              Text('CVV: 188'),
            ],
          ),
        ),
      ],
    );
  }
}

class NewCareDialog extends StatefulWidget {
  const NewCareDialog({super.key});

  @override
  State<NewCareDialog> createState() => _NewCareDialogState();
}

class _NewCareDialogState extends State<NewCareDialog> {
  final TextEditingController _title = TextEditingController();
  String _category = 'Bem-estar';

  @override
  void dispose() {
    _title.dispose();
    super.dispose();
  }

  void _submit() {
    final title = _title.text.trim();
    if (title.isEmpty) return;
    Navigator.of(context).pop(
      CareTask(title: title, time: '15:00', category: _category),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Novo cuidado'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          TextField(
            controller: _title,
            maxLength: 90,
            decoration: const InputDecoration(
              labelText: 'O que você quer cuidar?',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            initialValue: _category,
            decoration: const InputDecoration(
              labelText: 'Categoria',
              border: OutlineInputBorder(),
            ),
            items: const <DropdownMenuItem<String>>[
              DropdownMenuItem(value: 'Bem-estar', child: Text('Bem-estar')),
              DropdownMenuItem(value: 'Hidratação', child: Text('Hidratação')),
              DropdownMenuItem(value: 'Saúde', child: Text('Saúde')),
            ],
            onChanged: (value) =>
                setState(() => _category = value ?? 'Bem-estar'),
          ),
        ],
      ),
      actions: <Widget>[
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancelar'),
        ),
        FilledButton(
          onPressed: _submit,
          child: const Text('Adicionar cuidado'),
        ),
      ],
    );
  }
}

class TaskTile extends StatelessWidget {
  const TaskTile({super.key, required this.task, required this.onToggle});

  final CareTask task;
  final VoidCallback onToggle;

  @override
  Widget build(BuildContext context) {
    return CheckboxListTile(
      value: task.done,
      onChanged: (_) => onToggle(),
      controlAffinity: ListTileControlAffinity.leading,
      contentPadding: EdgeInsets.zero,
      title: Text(
        task.title,
        style: TextStyle(
          decoration: task.done ? TextDecoration.lineThrough : null,
        ),
      ),
      subtitle: Text('${task.time} · ${task.category}'),
    );
  }
}

class WireframeHeading extends StatelessWidget {
  const WireframeHeading({
    super.key,
    required this.eyebrow,
    required this.title,
    required this.subtitle,
  });

  final String eyebrow;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Text(
            eyebrow,
            style: const TextStyle(
              fontSize: 11,
              letterSpacing: 1.2,
              color: Colors.black54,
            ),
          ),
          const SizedBox(height: 6),
          Text(title, style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 4),
          Text(subtitle, style: const TextStyle(color: Colors.black54)),
        ],
      ),
    );
  }
}

class WireframeCard extends StatelessWidget {
  const WireframeCard({
    super.key,
    required this.title,
    required this.child,
    this.action,
  });

  final String title;
  final Widget child;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: Colors.grey.shade300),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: <Widget>[
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 15,
                ),
              ),
              if (action != null) action!,
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text(
          label,
          style: const TextStyle(fontSize: 11, color: Colors.black54),
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
        ),
      ],
    );
  }
}

class _LoadingLine extends StatelessWidget {
  const _LoadingLine();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.symmetric(vertical: 16),
      child: Center(child: CircularProgressIndicator()),
    );
  }
}
