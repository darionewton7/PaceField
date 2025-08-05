import 'package:flutter/material.dart';
import '../services/api_service.dart';

class RunProvider extends ChangeNotifier {
  final ApiService _apiService = ApiService();
  
  bool _isRunning = false;
  bool _isLoading = false;
  String? _errorMessage;
  String? _currentRunId;
  DateTime? _runStartTime;
  List<Map<String, dynamic>> _runHistory = [];
  Map<String, dynamic>? _runStats;
  
  // Getters
  bool get isRunning => _isRunning;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  String? get currentRunId => _currentRunId;
  DateTime? get runStartTime => _runStartTime;
  List<Map<String, dynamic>> get runHistory => _runHistory;
  Map<String, dynamic>? get runStats => _runStats;
  
  Duration get currentRunDuration {
    if (_runStartTime == null) return Duration.zero;
    return DateTime.now().difference(_runStartTime!);
  }
  
  Future<bool> startRun(String token, double latitude, double longitude) async {
    try {
      _isLoading = true;
      _errorMessage = null;
      notifyListeners();
      
      final response = await _apiService.startRun(token, {
        'startLocation': {
          'latitude': latitude,
          'longitude': longitude,
        }
      });
      
      if (response['success'] == true) {
        _isRunning = true;
        _currentRunId = response['runId'];
        _runStartTime = DateTime.parse(response['startTime']);
        _isLoading = false;
        notifyListeners();
        return true;
      }
      
      _errorMessage = 'Erro ao iniciar corrida';
      _isLoading = false;
      notifyListeners();
      return false;
      
    } catch (e) {
      _errorMessage = 'Erro ao iniciar corrida: $e';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }
  
  Future<Map<String, dynamic>?> finishRun(
    String token,
    double endLatitude,
    double endLongitude,
    List<Map<String, dynamic>> routeCoordinates,
    double distance,
    int duration,
    double averageSpeed,
    int caloriesBurned,
  ) async {
    try {
      if (_currentRunId == null) {
        _errorMessage = 'Nenhuma corrida ativa';
        notifyListeners();
        return null;
      }
      
      _isLoading = true;
      _errorMessage = null;
      notifyListeners();
      
      final response = await _apiService.finishRun(token, _currentRunId!, {
        'endLocation': {
          'latitude': endLatitude,
          'longitude': endLongitude,
        },
        'routeCoordinates': routeCoordinates,
        'distance': distance,
        'duration': duration,
        'averageSpeed': averageSpeed,
        'caloriesBurned': caloriesBurned,
      });
      
      if (response['success'] == true) {
        _isRunning = false;
        _currentRunId = null;
        _runStartTime = null;
        _isLoading = false;
        
        // Atualizar histórico
        await loadRunHistory(token);
        
        notifyListeners();
        return response;
      }
      
      _errorMessage = 'Erro ao finalizar corrida';
      _isLoading = false;
      notifyListeners();
      return null;
      
    } catch (e) {
      _errorMessage = 'Erro ao finalizar corrida: $e';
      _isLoading = false;
      notifyListeners();
      return null;
    }
  }
  
  Future<void> loadRunHistory(String token, {int page = 1, int limit = 20}) async {
    try {
      _isLoading = true;
      _errorMessage = null;
      notifyListeners();
      
      final response = await _apiService.getRunHistory(token, page: page, limit: limit);
      
      if (response['success'] == true) {
        _runHistory = List<Map<String, dynamic>>.from(response['runs']);
        _errorMessage = null;
      } else {
        _errorMessage = 'Erro ao carregar histórico';
      }
      
      _isLoading = false;
      notifyListeners();
      
    } catch (e) {
      _errorMessage = 'Erro ao carregar histórico: $e';
      _isLoading = false;
      notifyListeners();
    }
  }
  
  Future<void> loadRunStats(String token) async {
    try {
      _isLoading = true;
      _errorMessage = null;
      notifyListeners();
      
      final response = await _apiService.getRunStats(token);
      
      if (response['success'] == true) {
        _runStats = response['stats'];
        _errorMessage = null;
      } else {
        _errorMessage = 'Erro ao carregar estatísticas';
      }
      
      _isLoading = false;
      notifyListeners();
      
    } catch (e) {
      _errorMessage = 'Erro ao carregar estatísticas: $e';
      _isLoading = false;
      notifyListeners();
    }
  }
  
  void cancelRun() {
    _isRunning = false;
    _currentRunId = null;
    _runStartTime = null;
    notifyListeners();
  }
  
  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }
}

