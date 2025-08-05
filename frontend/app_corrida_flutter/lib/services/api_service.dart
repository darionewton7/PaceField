import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/user_model.dart';

class ApiService {
  // URL base da API - ajustar conforme necessário
  static const String baseUrl = 'https://3000-i9m4dknq3m448bslqpr87-a992a0ac.manusvm.computer/api';
  
  // Headers padrão
  Map<String, String> get _headers => {
    'Content-Type': 'application/json',
  };

  Map<String, String> _headersWithAuth(String token) => {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $token',
  };

  // Autenticação
  Future<UserModel> login(String firebaseToken) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: _headersWithAuth(firebaseToken),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return UserModel.fromJson(data['user']);
      } else {
        throw Exception('Erro no login: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<UserModel> getProfile(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/auth/profile'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return UserModel.fromJson(data['user']);
      } else {
        throw Exception('Erro ao obter perfil: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<UserModel> updateProfile(String token, Map<String, dynamic> updates) async {
    try {
      final response = await http.put(
        Uri.parse('$baseUrl/auth/profile'),
        headers: _headersWithAuth(token),
        body: json.encode(updates),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return UserModel.fromJson(data['user']);
      } else {
        throw Exception('Erro ao atualizar perfil: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  // Corridas
  Future<Map<String, dynamic>> startRun(String token, Map<String, dynamic> startData) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/runs/start'),
        headers: _headersWithAuth(token),
        body: json.encode(startData),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao iniciar corrida: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> finishRun(String token, String runId, Map<String, dynamic> runData) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/runs/$runId/finish'),
        headers: _headersWithAuth(token),
        body: json.encode(runData),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao finalizar corrida: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getRunHistory(String token, {int page = 1, int limit = 20}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/runs/history?page=$page&limit=$limit'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter histórico: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getRunStats(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/runs/stats/summary'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter estatísticas: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  // Territórios
  Future<Map<String, dynamic>> getNearbyTerritories(String token, double lat, double lng, {double radius = 5}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/territories/nearby?latitude=$lat&longitude=$lng&radius=$radius'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter territórios: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getMyTerritories(String token, {int page = 1, int limit = 20}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/territories/my-territories?page=$page&limit=$limit'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter meus territórios: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getTerritoryStats(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/territories/stats/overview'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter estatísticas de territórios: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  // Rankings
  Future<Map<String, dynamic>> getGlobalRanking(String token, {int page = 1, int limit = 50}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/ranking/global?page=$page&limit=$limit'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter ranking global: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getDistanceRanking(String token, {int page = 1, int limit = 50}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/ranking/distance?page=$page&limit=$limit'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter ranking por distância: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getTerritoriesRanking(String token, {int page = 1, int limit = 50}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/ranking/territories?page=$page&limit=$limit'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter ranking por territórios: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getWeeklyRanking(String token, {int page = 1, int limit = 50}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/ranking/weekly?page=$page&limit=$limit'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter ranking semanal: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }

  Future<Map<String, dynamic>> getLocalRanking(String token, double lat, double lng, {double radius = 10, int page = 1, int limit = 50}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/ranking/local?latitude=$lat&longitude=$lng&radius=$radius&page=$page&limit=$limit'),
        headers: _headersWithAuth(token),
      );

      if (response.statusCode == 200) {
        return json.decode(response.body);
      } else {
        throw Exception('Erro ao obter ranking local: ${response.body}');
      }
    } catch (e) {
      throw Exception('Erro de conexão: $e');
    }
  }
}

