<?php
session_start();
if (!isset($_SESSION['admin_autenticado'])) die("No autorizado");

if ($_FILES['qr_file']) {
    $target_dir = "../uploads/";
    $target_file = $target_dir . "qr_pago.jpg"; // Siempre se llamará igual para sobrescribir
    
    if (move_uploaded_file($_FILES['qr_file']['tmp_name'], $target_file)) {
        echo json_encode(['success' => true, 'url' => 'uploads/qr_pago.jpg']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error al subir']);
    }
}
?>