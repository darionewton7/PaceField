import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../providers/run_provider.dart';
import '../utils/theme.dart';
import 'dart:async';

class RunScreen extends StatefulWidget {
  const RunScreen({super.key});

  @override
  State<RunScreen> createState() => _RunScreenState();
}

class _RunScreenState extends State<RunScreen> {
  Timer? _timer;
  double _distance = 0.0;
  int _calories = 0;
  double _averageSpeed = 0.0;
  
  // Simulação de dados de corrida
  final List<Map<String, dynamic>> _routeCoordinates = [];

  @override
  void initState() {
    super.initState();
    _startRunTracking();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _startRunTracking() {
    final runProvider = Provider.of<RunProvider>(context, listen: false);
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    
    if (!runProvider.isRunning) {
      // Simular início da corrida
      runProvider.startRun(
        authProvider.getIdToken().toString(),
        -23.5505, // Latitude de exemplo (São Paulo)
        -46.6333, // Longitude de exemplo (São Paulo)
      );
    }
    
    // Timer para atualizar dados da corrida
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      setState(() {
        _distance += 0.002; // Simular movimento
        _calories = (_distance * 60).round(); // Aproximação de calorias
        
        final duration = runProvider.currentRunDuration.inSeconds;
        if (duration > 0) {
          _averageSpeed = (_distance / (duration / 3600)); // km/h
        }
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        title: const Text('Corrida em Andamento'),
        leading: IconButton(
          icon: const Icon(Icons.close),
          onPressed: _showExitDialog,
        ),
      ),
      body: Consumer<RunProvider>(
        builder: (context, runProvider, _) {
          return Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                // Timer principal
                _buildMainTimer(runProvider),
                
                const SizedBox(height: 32),
                
                // Estatísticas da corrida
                _buildRunStats(),
                
                const SizedBox(height: 32),
                
                // Mapa placeholder
                _buildMapPlaceholder(),
                
                const Spacer(),
                
                // Botões de controle
                _buildControlButtons(runProvider),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildMainTimer(RunProvider runProvider) {
    final duration = runProvider.currentRunDuration;
    final hours = duration.inHours;
    final minutes = duration.inMinutes % 60;
    final seconds = duration.inSeconds % 60;
    
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: AppTheme.primaryColor.withOpacity(0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.primaryColor.withOpacity(0.3)),
      ),
      child: Column(
        children: [
          Text(
            '${hours.toString().padLeft(2, '0')}:${minutes.toString().padLeft(2, '0')}:${seconds.toString().padLeft(2, '0')}',
            style: const TextStyle(
              fontSize: 48,
              fontWeight: FontWeight.bold,
              color: Colors.white,
              fontFamily: 'monospace',
            ),
          ),
          
          const SizedBox(height: 8),
          
          const Text(
            'Tempo de Corrida',
            style: TextStyle(
              fontSize: 16,
              color: Colors.white70,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRunStats() {
    return Row(
      children: [
        Expanded(
          child: _buildStatCard(
            'Distância',
            '${_distance.toStringAsFixed(2)} km',
            Icons.straighten,
            AppTheme.accentColor,
          ),
        ),
        
        const SizedBox(width: 16),
        
        Expanded(
          child: _buildStatCard(
            'Velocidade',
            '${_averageSpeed.toStringAsFixed(1)} km/h',
            Icons.speed,
            AppTheme.successColor,
          ),
        ),
        
        const SizedBox(width: 16),
        
        Expanded(
          child: _buildStatCard(
            'Calorias',
            '$_calories kcal',
            Icons.local_fire_department,
            AppTheme.errorColor,
          ),
        ),
      ],
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Column(
        children: [
          Icon(icon, color: color, size: 24),
          const SizedBox(height: 8),
          Text(
            value,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: color,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            title,
            style: const TextStyle(
              fontSize: 12,
              color: Colors.white70,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMapPlaceholder() {
    return Expanded(
      child: Container(
        width: double.infinity,
        decoration: BoxDecoration(
          color: Colors.grey[900],
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.grey[700]!),
        ),
        child: const Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.map,
              size: 48,
              color: Colors.white54,
            ),
            SizedBox(height: 8),
            Text(
              'Mapa da Rota',
              style: TextStyle(
                color: Colors.white54,
                fontSize: 16,
              ),
            ),
            Text(
              'GPS tracking em tempo real',
              style: TextStyle(
                color: Colors.white38,
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildControlButtons(RunProvider runProvider) {
    return Row(
      children: [
        Expanded(
          child: OutlinedButton.icon(
            onPressed: _pauseRun,
            icon: const Icon(Icons.pause),
            label: const Text('Pausar'),
            style: OutlinedButton.styleFrom(
              foregroundColor: Colors.white,
              side: const BorderSide(color: Colors.white),
              padding: const EdgeInsets.symmetric(vertical: 16),
            ),
          ),
        ),
        
        const SizedBox(width: 16),
        
        Expanded(
          child: ElevatedButton.icon(
            onPressed: () => _finishRun(runProvider),
            icon: const Icon(Icons.stop),
            label: const Text('Finalizar'),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.errorColor,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 16),
            ),
          ),
        ),
      ],
    );
  }

  void _pauseRun() {
    // TODO: Implementar pausa da corrida
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Corrida pausada')),
    );
  }

  Future<void> _finishRun(RunProvider runProvider) async {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    
    // Simular coordenadas finais
    _routeCoordinates.add({
      'latitude': -23.5505,
      'longitude': -46.6333,
    });
    
    final result = await runProvider.finishRun(
      (await authProvider.getIdToken())!,
      -23.5505, // Latitude final
      -46.6333, // Longitude final
      _routeCoordinates,
      _distance,
      runProvider.currentRunDuration.inSeconds,
      _averageSpeed,
      _calories,
    );
    
    if (result != null && mounted) {
      _showRunSummary(result);
    }
  }

  void _showRunSummary(Map<String, dynamic> result) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => AlertDialog(
        title: const Text('Corrida Finalizada!'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Distância: ${result['run']['distance'].toStringAsFixed(2)} km'),
            Text('Tempo: ${_formatDuration(result['run']['duration'])}'),
            Text('Velocidade Média: ${result['run']['averageSpeed'].toStringAsFixed(1)} km/h'),
            Text('Calorias: ${result['run']['caloriesBurned']} kcal'),
            const SizedBox(height: 16),
            Text('🏆 XP Ganho: ${result['run']['experienceGained']}'),
            Text('🪙 Moedas: ${result['run']['coinsEarned']}'),
            Text('🏰 Territórios: ${result['run']['territoriesConquered']}'),
            
            if (result['run']['levelUp'] == true) ...[
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppTheme.accentColor.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  '🎉 Level Up! Nível ${result['run']['newLevel']}',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: AppTheme.accentColor,
                  ),
                ),
              ),
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.of(context).pop();
              context.pop();
            },
            child: const Text('Continuar'),
          ),
        ],
      ),
    );
  }

  void _showExitDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sair da Corrida'),
        content: const Text('Tem certeza que deseja sair? Sua corrida será perdida.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Cancelar'),
          ),
          TextButton(
            onPressed: () {
              final runProvider = Provider.of<RunProvider>(context, listen: false);
              runProvider.cancelRun();
              Navigator.of(context).pop();
              context.pop();
            },
            child: const Text('Sair'),
          ),
        ],
      ),
    );
  }

  String _formatDuration(int seconds) {
    final hours = seconds ~/ 3600;
    final minutes = (seconds % 3600) ~/ 60;
    final secs = seconds % 60;
    
    if (hours > 0) {
      return '${hours}h ${minutes}min ${secs}s';
    }
    return '${minutes}min ${secs}s';
  }
}

