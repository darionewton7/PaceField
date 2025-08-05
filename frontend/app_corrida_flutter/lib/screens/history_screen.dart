import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../providers/run_provider.dart';
import '../utils/theme.dart';

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final runProvider = Provider.of<RunProvider>(context, listen: false);
    final token = await authProvider.getIdToken();
    
    if (token != null) {
      await Future.wait([
        runProvider.loadRunHistory(token),
        runProvider.loadRunStats(token),
      ]);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Histórico de Corridas'),
        actions: [
          IconButton(
            icon: const Icon(Icons.analytics),
            onPressed: _showStatsDialog,
          ),
        ],
      ),
      body: Consumer<RunProvider>(
        builder: (context, runProvider, _) {
          if (runProvider.isLoading) {
            return const Center(child: CircularProgressIndicator());
          }

          return RefreshIndicator(
            onRefresh: _loadData,
            child: CustomScrollView(
              slivers: [
                // Estatísticas resumidas
                SliverToBoxAdapter(
                  child: _buildStatsOverview(runProvider),
                ),
                
                // Lista de corridas
                _buildRunsList(runProvider),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildStatsOverview(RunProvider runProvider) {
    final stats = runProvider.runStats;
    if (stats == null) return const SizedBox.shrink();

    return Container(
      margin: const EdgeInsets.all(16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [AppTheme.primaryColor, AppTheme.secondaryColor],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Resumo Geral',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),
          
          const SizedBox(height: 16),
          
          Row(
            children: [
              Expanded(
                child: _buildStatItem(
                  '${stats['totalRuns'] ?? 0}',
                  'Corridas',
                  Icons.directions_run,
                ),
              ),
              Expanded(
                child: _buildStatItem(
                  _formatDistance(stats['totalDistance'] ?? 0),
                  'Distância',
                  Icons.straighten,
                ),
              ),
              Expanded(
                child: _buildStatItem(
                  _formatTime(stats['totalDuration'] ?? 0),
                  'Tempo',
                  Icons.timer,
                ),
              ),
            ],
          ),
          
          const SizedBox(height: 12),
          
          Row(
            children: [
              Expanded(
                child: _buildStatItem(
                  '${stats['totalCalories'] ?? 0}',
                  'Calorias',
                  Icons.local_fire_department,
                ),
              ),
              Expanded(
                child: _buildStatItem(
                  '${(stats['averageSpeed'] ?? 0).toStringAsFixed(1)} km/h',
                  'Vel. Média',
                  Icons.speed,
                ),
              ),
              Expanded(
                child: _buildStatItem(
                  _formatDistance(stats['longestRun'] ?? 0),
                  'Maior Corrida',
                  Icons.emoji_events,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStatItem(String value, String label, IconData icon) {
    return Column(
      children: [
        Icon(icon, color: Colors.white70, size: 20),
        const SizedBox(height: 4),
        Text(
          value,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.bold,
            color: Colors.white,
          ),
        ),
        Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            color: Colors.white70,
          ),
        ),
      ],
    );
  }

  Widget _buildRunsList(RunProvider runProvider) {
    final runs = runProvider.runHistory;
    
    if (runs.isEmpty) {
      return SliverFillRemaining(
        child: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(
                Icons.directions_run,
                size: 64,
                color: AppTheme.textSecondaryColor,
              ),
              const SizedBox(height: 16),
              Text(
                'Nenhuma corrida registrada',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: AppTheme.textSecondaryColor,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Comece sua primeira corrida!',
                style: TextStyle(
                  color: AppTheme.textSecondaryColor,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return SliverList(
      delegate: SliverChildBuilderDelegate(
        (context, index) {
          final run = runs[index];
          return _buildRunItem(run);
        },
        childCount: runs.length,
      ),
    );
  }

  Widget _buildRunItem(Map<String, dynamic> run) {
    final startTime = DateTime.parse(run['start_time']);
    final distance = (run['distance'] ?? 0).toDouble();
    final duration = run['duration'] ?? 0;
    final avgSpeed = (run['average_speed'] ?? 0).toDouble();
    final calories = run['calories_burned'] ?? 0;
    final territoriesConquered = (run['territories_conquered'] as List?)?.length ?? 0;
    final experienceGained = run['experience_gained'] ?? 0;
    final coinsEarned = run['coins_earned'] ?? 0;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header da corrida
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    _formatDate(startTime),
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppTheme.primaryColor.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      _formatTime(duration),
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppTheme.primaryColor,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                ],
              ),
              
              const SizedBox(height: 12),
              
              // Estatísticas principais
              Row(
                children: [
                  Expanded(
                    child: _buildRunStatItem(
                      _formatDistance(distance),
                      'Distância',
                      Icons.straighten,
                      AppTheme.primaryColor,
                    ),
                  ),
                  Expanded(
                    child: _buildRunStatItem(
                      '${avgSpeed.toStringAsFixed(1)} km/h',
                      'Velocidade',
                      Icons.speed,
                      AppTheme.accentColor,
                    ),
                  ),
                  Expanded(
                    child: _buildRunStatItem(
                      '$calories kcal',
                      'Calorias',
                      Icons.local_fire_department,
                      AppTheme.errorColor,
                    ),
                  ),
                ],
              ),
              
              if (territoriesConquered > 0 || experienceGained > 0 || coinsEarned > 0) ...[
                const SizedBox(height: 12),
                const Divider(),
                const SizedBox(height: 8),
                
                // Recompensas
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    if (territoriesConquered > 0)
                      _buildRewardItem(
                        '$territoriesConquered',
                        'Territórios',
                        Icons.location_on,
                        AppTheme.successColor,
                      ),
                    if (experienceGained > 0)
                      _buildRewardItem(
                        '$experienceGained',
                        'XP',
                        Icons.star,
                        AppTheme.accentColor,
                      ),
                    if (coinsEarned > 0)
                      _buildRewardItem(
                        '$coinsEarned',
                        'Moedas',
                        Icons.monetization_on,
                        AppTheme.warningColor,
                      ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRunStatItem(String value, String label, IconData icon, Color color) {
    return Column(
      children: [
        Icon(icon, color: color, size: 20),
        const SizedBox(height: 4),
        Text(
          value,
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
        Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            color: AppTheme.textSecondaryColor,
          ),
        ),
      ],
    );
  }

  Widget _buildRewardItem(String value, String label, IconData icon, Color color) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, color: color, size: 16),
        const SizedBox(width: 4),
        Text(
          value,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
        const SizedBox(width: 2),
        Text(
          label,
          style: const TextStyle(
            fontSize: 10,
            color: AppTheme.textSecondaryColor,
          ),
        ),
      ],
    );
  }

  String _formatDistance(double distance) {
    if (distance < 1) {
      return '${(distance * 1000).toInt()}m';
    }
    return '${distance.toStringAsFixed(1)}km';
  }

  String _formatTime(int seconds) {
    final hours = seconds ~/ 3600;
    final minutes = (seconds % 3600) ~/ 60;
    
    if (hours > 0) {
      return '${hours}h ${minutes}min';
    }
    return '${minutes}min';
  }

  String _formatDate(DateTime date) {
    final now = DateTime.now();
    final difference = now.difference(date).inDays;
    
    if (difference == 0) {
      return 'Hoje, ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
    } else if (difference == 1) {
      return 'Ontem, ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
    } else if (difference < 7) {
      final weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      return '${weekdays[date.weekday % 7]}, ${date.day}/${date.month}';
    } else {
      return '${date.day}/${date.month}/${date.year}';
    }
  }

  void _showStatsDialog() {
    final runProvider = Provider.of<RunProvider>(context, listen: false);
    final stats = runProvider.runStats;
    
    if (stats == null) return;

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Estatísticas Detalhadas'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildStatRow('Total de Corridas', '${stats['totalRuns'] ?? 0}'),
              _buildStatRow('Distância Total', _formatDistance(stats['totalDistance'] ?? 0)),
              _buildStatRow('Tempo Total', _formatTime(stats['totalDuration'] ?? 0)),
              _buildStatRow('Calorias Totais', '${stats['totalCalories'] ?? 0} kcal'),
              _buildStatRow('Velocidade Média', '${(stats['averageSpeed'] ?? 0).toStringAsFixed(1)} km/h'),
              _buildStatRow('Maior Corrida', _formatDistance(stats['longestRun'] ?? 0)),
              _buildStatRow('Maior Duração', _formatTime(stats['longestDuration'] ?? 0)),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Fechar'),
          ),
        ],
      ),
    );
  }

  Widget _buildStatRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label),
          Text(
            value,
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }
}

