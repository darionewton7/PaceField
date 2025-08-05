class UserModel {
  final String id;
  final String email;
  final String displayName;
  final String? photoUrl;
  final int level;
  final int experiencePoints;
  final double totalDistance;
  final int totalTime;
  final int totalCalories;
  final int territoriesCount;
  final int coins;
  final DateTime? lastActive;
  final DateTime? createdAt;

  UserModel({
    required this.id,
    required this.email,
    required this.displayName,
    this.photoUrl,
    required this.level,
    required this.experiencePoints,
    required this.totalDistance,
    required this.totalTime,
    required this.totalCalories,
    required this.territoriesCount,
    required this.coins,
    this.lastActive,
    this.createdAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? '',
      email: json['email'] ?? '',
      displayName: json['displayName'] ?? '',
      photoUrl: json['photoUrl'],
      level: json['level'] ?? 1,
      experiencePoints: json['experiencePoints'] ?? 0,
      totalDistance: (json['totalDistance'] ?? 0).toDouble(),
      totalTime: json['totalTime'] ?? 0,
      totalCalories: json['totalCalories'] ?? 0,
      territoriesCount: json['territoriesCount'] ?? 0,
      coins: json['coins'] ?? 0,
      lastActive: json['lastActive'] != null 
          ? DateTime.parse(json['lastActive']) 
          : null,
      createdAt: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt']) 
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'email': email,
      'displayName': displayName,
      'photoUrl': photoUrl,
      'level': level,
      'experiencePoints': experiencePoints,
      'totalDistance': totalDistance,
      'totalTime': totalTime,
      'totalCalories': totalCalories,
      'territoriesCount': territoriesCount,
      'coins': coins,
      'lastActive': lastActive?.toIso8601String(),
      'createdAt': createdAt?.toIso8601String(),
    };
  }

  UserModel copyWith({
    String? id,
    String? email,
    String? displayName,
    String? photoUrl,
    int? level,
    int? experiencePoints,
    double? totalDistance,
    int? totalTime,
    int? totalCalories,
    int? territoriesCount,
    int? coins,
    DateTime? lastActive,
    DateTime? createdAt,
  }) {
    return UserModel(
      id: id ?? this.id,
      email: email ?? this.email,
      displayName: displayName ?? this.displayName,
      photoUrl: photoUrl ?? this.photoUrl,
      level: level ?? this.level,
      experiencePoints: experiencePoints ?? this.experiencePoints,
      totalDistance: totalDistance ?? this.totalDistance,
      totalTime: totalTime ?? this.totalTime,
      totalCalories: totalCalories ?? this.totalCalories,
      territoriesCount: territoriesCount ?? this.territoriesCount,
      coins: coins ?? this.coins,
      lastActive: lastActive ?? this.lastActive,
      createdAt: createdAt ?? this.createdAt,
    );
  }

  // Métodos utilitários
  double get averageSpeed {
    if (totalTime == 0) return 0;
    return totalDistance / (totalTime / 3600); // km/h
  }

  int get experienceToNextLevel {
    return ((level) * 1000) - experiencePoints;
  }

  double get levelProgress {
    final currentLevelExp = (level - 1) * 1000;
    final nextLevelExp = level * 1000;
    final progress = (experiencePoints - currentLevelExp) / (nextLevelExp - currentLevelExp);
    return progress.clamp(0.0, 1.0);
  }

  String get formattedDistance {
    if (totalDistance < 1) {
      return '${(totalDistance * 1000).toInt()}m';
    }
    return '${totalDistance.toStringAsFixed(1)}km';
  }

  String get formattedTime {
    final hours = totalTime ~/ 3600;
    final minutes = (totalTime % 3600) ~/ 60;
    
    if (hours > 0) {
      return '${hours}h ${minutes}min';
    }
    return '${minutes}min';
  }

  String get formattedAverageSpeed {
    return '${averageSpeed.toStringAsFixed(1)} km/h';
  }
}

