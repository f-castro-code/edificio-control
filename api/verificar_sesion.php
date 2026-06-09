<?php
session_start();
header('Content-Type: application/json');

// Verificamos si existe la variable de sesión
if (isset($_SESSION['admin_autenticado']) && $_SESSION['admin_autenticado'] === true) {
    echo json_encode(['autenticado' => true]);
} else {
    echo json_encode(['autenticado' => false]);
}
?>