import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_service.dart';
import '../utils/theme.dart';

class RankingScreen extends StatefulWidget {
  const RankingScreen({super.key});

  @override
  State<RankingScreen> createState() => _RankingScreenState();
}

class _RankingScreenState extends State<RankingScreen> with TickerProviderStateMixin {
  late TabController _tabController;
  final ApiService _apiService = ApiService();
  
  Map<String, List<Map<String, dynamic>>> _rankings = {
    'global': [],
    'distance': [],
    'territories': [],
    'weekly': [],
  };
  
  Map<String, bool> _loading = {
    'global': false,
    'distance': false,
    'territories': false,
    'weekly': false,
  };

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    _loadRankings();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadRankings() async {
    final authProvider = Provider.of<AuthProvider>(context, listen: false);
    final token = await authProvider.getIdToken();
    
    if (token == null) return;

    // Carregar todos os rankings
    await Future.wait([
      _loadGlobalRanking(token),
      _loadDistanceRanking(token),
      _loadTerritoriesRanking(token),
      _loadWeeklyRanking(token),
    ]);
  }

  Future<void> _loadGlobalRanking(String token) async {
    setState(() => _loading['global'] = true);
    try {
      final response = await _apiService.getGlobalRanking(token);
      if (response['success'] == true) {
        setState(() {
          _rankings['global'] = List<Map<String, dynamic>>.from(response['ranking']);
        });
      }
    } catch (e) {
      print('Erro ao carregar ranking global: $e');
    }
    setState(() => _loading['global'] = false);
  }

  Future<void> _loadDistanceRanking(String token) async {
    setState(() => _loading['distance'] = true);
    try {
      final response = await _apiService.getDistanceRanking(token);
      if (response['success'] == true) {
        setState(() {
          _rankings['distance'] = List<Map<String, dynamic>>.from(response['ranking']);
        });
      }
    } catch (e) {
      print('Erro ao carregar ranking de distância: $e');
    }
    setState(() => _loading['distance'] = false);
  }

  Future<void> _loadTerritoriesRanking(String token) async {
    setState(() => _loading['territories'] = true);
    try {
      final response = await _apiService.getTerritoriesRanking(token);
      if (response['success'] == true) {
        setState(() {
          _rankings['territories'] = List<Map<String, dynamic>>.from(response['ranking']);
        });
      }
    } catch (e) {
      print('Erro ao carregar ranking de territórios: $e');
    }
    setState(() => _loading['territories'] = false);
  }

  Future<void> _loadWeeklyRanking(String token) async {
    setState(() => _loading['weekly'] = true);
    try {
      final response = await _apiService.getWeeklyRanking(token);
      if (response['success'] == true) {
        setState(() {
          _rankings['weekly'] = List<Map<String, dynamic>>.from(response['ranking']);
        });
      }
    } catch (e) {
      print('Erro ao carregar ranking semanal: $e');
    }
    setState(() => _loading['weekly'] = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Rankings'),
        bottom: TabBar(
          controller: _tabController,
          tabs: const [
            Tab(text: 'Global'),
            Tab(text: 'Distância'),
            Tab(text: 'Territórios'),
            Tab(text: 'Semanal'),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadRankings,
          ),
        ],
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildRankingList('global', 'Ranking Global por XP'),
          _buildRankingList('distance', 'Ranking por Distância'),
          _buildRankingList('territories', 'Ranking por Territórios'),
          _buildRankingList('weekly', 'Ranking Semanal'),
        ],
      ),
    );
  }

  Widget _buildRankingList(String type, String title) {
    final isLoading = _loading[type] ?? false;
    final ranking = _rankings[type] ?? [];

    if (isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (ranking.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.leaderboard,
              size: 64,
              color: AppTheme.textSecondaryColor,
            ),
            const SizedBox(height: 16),
            Text(
              'Nenhum dado disponível',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: AppTheme.textSecondaryColor,
              ),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadRankings,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: ranking.length,
        itemBuilder: (context, index) {
          final player = ranking[index];
          return _buildRankingItem(player, type);
        },
      ),
    );
  }

  Widget _buildRankingItem(Map<String, dynamic> player, String type) {
    final isCurrentUser = player['isCurrentUser'] ?? false;
    final position = player['position'] ?? 0;
    
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(
        color: isCurrentUser ? AppTheme.primaryColor.withOpacity(0.1) : null,
        borderRadius: BorderRadius.circular(12),
        border: isCurrentUser 
          ? Border.all(color: AppTheme.primaryColor.withOpacity(0.3))
          : null,
      ),
      child: ListTile(
        leading: _buildPositionBadge(position),
        title: Text(
          player['displayName'] ?? 'Usuário',
          style: TextStyle(
            fontWeight: isCurrentUser ? FontWeight.bold : FontWeight.normal,
          ),
        ),
        subtitle: Text(_getSubtitleForType(player, type)),
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              _getMainValueForType(player, type),
              style: const TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 16,
              ),
            ),
            if (player['level'] != null)
              Text(
                'Nível ${player['level']}',
                style: const TextStyle(
                  fontSize: 12,
                  color: AppTheme.textSecondaryColor,
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildPositionBadge(int position) {
    Color badgeColor;
    Widget content;

    if (position == 1) {
      badgeColor = const Color(0xFFFFD700); // Ouro
      content = const Icon(Icons.emoji_events, color: Colors.white, size: 20);
    } else if (position == 2) {
      badgeColor = const Color(0xFFC0C0C0); // Prata
      content = const Icon(Icons.emoji_events, color: Colors.white, size: 20);
    } else if (position == 3) {
      badgeColor = const Color(0xFFCD7F32); // Bronze
      content = const Icon(Icons.emoji_events, color: Colors.white, size: 20);
    } else {
      badgeColor = AppTheme.textSecondaryColor;
      content = Text(
        '$position',
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.bold,
          fontSize: 12,
        ),
      );
    }

    return Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: badgeColor,
        shape: BoxShape.circle,
      ),
      child: Center(child: content),
    );
  }

  String _getSubtitleForType(Map<String, dynamic> player, String type) {
    switch (type) {
      case 'global':
        return '${player['experiencePoints'] ?? 0} XP • ${player['territoriesCount'] ?? 0} territórios';
      case 'distance':
        final distance = (player['totalDistance'] ?? 0).toDouble();
        final time = player['totalTime'] ?? 0;
        return '${_formatTime(time)} • ${player['totalCalories'] ?? 0} kcal';
      case 'territories':
        return '${player['experiencePoints'] ?? 0} XP';
      case 'weekly':
        return '${player['runsCount'] ?? 0} corridas • ${player['totalCoins'] ?? 0} moedas';
      default:
        return '';
    }
  }

  String _getMainValueForType(Map<String, dynamic> player, String type) {
    switch (type) {
      case 'global':
        return '${player['experiencePoints'] ?? 0} XP';
      case 'distance':
        final distance = (player['totalDistance'] ?? 0).toDouble();
        return distance < 1 
          ? '${(distance * 1000).toInt()}m'
          : '${distance.toStringAsFixed(1)}km';
      case 'territories':
        return '${player['territoriesCount'] ?? 0}';
      case 'weekly':
        return '${player['totalExperience'] ?? 0} XP';
      default:
        return '';
    }
  }

  String _formatTime(int seconds) {
    final hours = seconds ~/ 3600;
    final minutes = (seconds % 3600) ~/ 60;
    
    if (hours > 0) {
      return '${hours}h ${minutes}min';
    }
    return '${minutes}min';
  }
}

