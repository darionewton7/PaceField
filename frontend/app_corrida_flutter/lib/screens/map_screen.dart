import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../utils/theme.dart';

class MapScreen extends StatefulWidget {
  const MapScreen({super.key});

  @override
  State<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends State<MapScreen> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mapa de Territórios'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _refreshMap,
          ),
        ],
      ),
      body: Stack(
        children: [
          // Placeholder para o mapa
          Container(
            width: double.infinity,
            height: double.infinity,
            color: Colors.grey[200],
            child: const Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.map,
                    size: 80,
                    color: AppTheme.textSecondaryColor,
                  ),
                  SizedBox(height: 16),
                  Text(
                    'Mapa de Territórios',
                    style: TextStyle(
                      fontSize: 18,
                      color: AppTheme.textSecondaryColor,
                    ),
                  ),
                  SizedBox(height: 8),
                  Text(
                    'Google Maps será integrado aqui',
                    style: TextStyle(
                      fontSize: 14,
                      color: AppTheme.textSecondaryColor,
                    ),
                  ),
                ],
              ),
            ),
          ),
          
          // Informações do usuário no topo
          Positioned(
            top: 16,
            left: 16,
            right: 16,
            child: _buildUserInfoCard(),
          ),
          
          // Botão de iniciar corrida
          Positioned(
            bottom: 100,
            right: 16,
            child: _buildStartRunButton(),
          ),
          
          // Painel de territórios próximos
          Positioned(
            bottom: 16,
            left: 16,
            right: 16,
            child: _buildNearbyTerritoriesPanel(),
          ),
        ],
      ),
    );
  }

  Widget _buildUserInfoCard() {
    return Consumer<AuthProvider>(
      builder: (context, authProvider, _) {
        final user = authProvider.user;
        if (user == null) return const SizedBox.shrink();
        
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 20,
                  backgroundImage: user.photoUrl != null 
                    ? NetworkImage(user.photoUrl!)
                    : null,
                  child: user.photoUrl == null 
                    ? Text(user.displayName.isNotEmpty ? user.displayName[0].toUpperCase() : 'U')
                    : null,
                ),
                
                const SizedBox(width: 12),
                
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user.displayName,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                        ),
                      ),
                      Text(
                        'Nível ${user.level} • ${user.territoriesCount} territórios',
                        style: const TextStyle(
                          color: AppTheme.textSecondaryColor,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.monetization_on, size: 16, color: AppTheme.accentColor),
                        const SizedBox(width: 4),
                        Text(
                          '${user.coins}',
                          style: const TextStyle(
                            fontWeight: FontWeight.bold,
                            color: AppTheme.accentColor,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Container(
                      width: 60,
                      height: 4,
                      decoration: BoxDecoration(
                        color: Colors.grey[300],
                        borderRadius: BorderRadius.circular(2),
                      ),
                      child: FractionallySizedBox(
                        alignment: Alignment.centerLeft,
                        widthFactor: user.levelProgress,
                        child: Container(
                          decoration: BoxDecoration(
                            color: AppTheme.primaryColor,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildStartRunButton() {
    return FloatingActionButton.extended(
      onPressed: _startRun,
      backgroundColor: AppTheme.accentColor,
      icon: const Icon(Icons.play_arrow),
      label: const Text('Iniciar Corrida'),
    );
  }

  Widget _buildNearbyTerritoriesPanel() {
    return Container(
      height: 80,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            const Icon(
              Icons.location_on,
              color: AppTheme.primaryColor,
              size: 24,
            ),
            
            const SizedBox(width: 12),
            
            const Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    'Territórios Próximos',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
                  ),
                  Text(
                    '5 territórios neutros • 3 inimigos',
                    style: TextStyle(
                      color: AppTheme.textSecondaryColor,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ),
            
            IconButton(
              onPressed: _showTerritoriesDetails,
              icon: const Icon(Icons.arrow_forward_ios),
            ),
          ],
        ),
      ),
    );
  }

  void _refreshMap() {
    // TODO: Implementar refresh do mapa
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Atualizando mapa...')),
    );
  }

  void _startRun() {
    context.push('/run');
  }

  void _showTerritoriesDetails() {
    showModalBottomSheet(
      context: context,
      builder: (context) => Container(
        padding: const EdgeInsets.all(16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Territórios Próximos',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            
            const SizedBox(height: 16),
            
            _buildTerritoryItem('Centro-01', 'Neutro', Colors.grey),
            _buildTerritoryItem('Centro-02', 'João Silva (Nv. 5)', AppTheme.errorColor),
            _buildTerritoryItem('Centro-03', 'Neutro', Colors.grey),
            _buildTerritoryItem('Centro-04', 'Maria Santos (Nv. 3)', AppTheme.errorColor),
            _buildTerritoryItem('Centro-05', 'Seu', AppTheme.successColor),
            
            const SizedBox(height: 16),
            
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Fechar'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTerritoryItem(String name, String owner, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Container(
            width: 12,
            height: 12,
            decoration: BoxDecoration(
              color: color,
              shape: BoxShape.circle,
            ),
          ),
          
          const SizedBox(width: 12),
          
          Expanded(
            child: Text(name),
          ),
          
          Text(
            owner,
            style: TextStyle(
              color: color,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

