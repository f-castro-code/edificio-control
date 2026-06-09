<?php
session_start();
header('Content-Type: application/json');

// Obtenemos los datos que enviaste con JSON.stringify desde app.js
$datos = json_decode(file_get_contents('php://input'), true);

// CONTRASEÑA MAESTRA (Cámbiala por la que prefieras)
$password_correcta = "admin123";

if (isset($datos['password']) && $datos['password'] === $password_correcta) {
    // Si la contraseña es correcta, creamos la sesión
    $_SESSION['admin_autenticado'] = true;
    echo json_encode(['success' => true]);
} else {
    // Si es incorrecta, mandamos error 401 (No autorizado)
    http_response_code(401);
    echo json_encode(['error' => 'Contraseña incorrecta']);
}
?>