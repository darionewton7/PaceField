import 'package:flutter/material.dart';

class UserProvider extends ChangeNotifier {
  // Este provider pode ser usado para funcionalidades específicas do usuário
  // que não estão diretamente relacionadas à autenticação
  
  bool _isLoading = false;
  String? _errorMessage;
  
  // Getters
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  
  void setLoading(bool loading) {
    _isLoading = loading;
    notifyListeners();
  }
  
  void setError(String? error) {
    _errorMessage = error;
    notifyListeners();
  }
  
  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }
}

