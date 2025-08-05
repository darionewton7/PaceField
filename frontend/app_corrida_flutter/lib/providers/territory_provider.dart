import 'package:flutter/material.dart';
import '../services/api_service.dart';

class TerritoryProvider extends ChangeNotifier {
  final ApiService _apiService = ApiService();
  
  bool _isLoading = false;
  String? _errorMessage;
  List<Map<String, dynamic>> _nearbyTerritories = [];
  List<Map<String, dynamic>> _myTerritories = [];
  Map<String, dynamic>? _territoryStats;
  
  // Getters
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  List<Map<String, dynamic>> get nearbyTerritories => _nearbyTerritories;
  List<Map<String, dynamic>> get myTerritories => _myTerritories;
  Map<String, dynamic>? get territoryStats => _territoryStats;
  
  Future<void> loadNearbyTerritories(String token, double latitude, double longitude, {double radius = 5}) async {
    try {
      _isLoading = true;
      _errorMessage = null;
      notifyListeners();
      
      final response = await _apiService.getNearbyTerritories(token, latitude, longitude, radius: radius);
      
      if (response['success'] == true) {
        _nearbyTerritories = List<Map<String, dynamic>>.from(response['territories']);
        _errorMessage = null;
      } else {
        _errorMessage = 'Erro ao carregar territórios próximos';
      }
      
      _isLoading = false;
      notifyListeners();
      
    } catch (e) {
      _errorMessage = 'Erro ao carregar territórios próximos: $e';
      _isLoading = false;
      notifyListeners();
    }
  }
  
  Future<void> loadMyTerritories(String token, {int page = 1, int limit = 20}) async {
    try {
      _isLoading = true;
      _errorMessage = null;
      notifyListeners();
      
      final response = await _apiService.getMyTerritories(token, page: page, limit: limit);
      
      if (response['success'] == true) {
        _myTerritories = List<Map<String, dynamic>>.from(response['territories']);
        _errorMessage = null;
      } else {
        _errorMessage = 'Erro ao carregar meus territórios';
      }
      
      _isLoading = false;
      notifyListeners();
      
    } catch (e) {
      _errorMessage = 'Erro ao carregar meus territórios: $e';
      _isLoading = false;
      notifyListeners();
    }
  }
  
  Future<void> loadTerritoryStats(String token) async {
    try {
      _isLoading = true;
      _errorMessage = null;
      notifyListeners();
      
      final response = await _apiService.getTerritoryStats(token);
      
      if (response['success'] == true) {
        _territoryStats = response['stats'];
        _errorMessage = null;
      } else {
        _errorMessage = 'Erro ao carregar estatísticas de territórios';
      }
      
      _isLoading = false;
      notifyListeners();
      
    } catch (e) {
      _errorMessage = 'Erro ao carregar estatísticas de territórios: $e';
      _isLoading = false;
      notifyListeners();
    }
  }
  
  int get neutralTerritories {
    return _nearbyTerritories.where((t) => t['owner'] == null).length;
  }
  
  int get enemyTerritories {
    return _nearbyTerritories.where((t) => t['owner'] != null).length;
  }
  
  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }
}

