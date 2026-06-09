<?php
session_start();
session_destroy(); // Destruimos toda la información de la sesión
header('Content-Type: application/json');
echo json_encode(['success' => true, 'message' => 'Sesión cerrada']);
?>