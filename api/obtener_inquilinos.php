<?php
header('Content-Type: application/json');
require_once 'conexion.php';

try {
    $stmt = $pdo->query("SELECT * FROM inquilinos");
    $inquilinos = $stmt->fetchAll();
    
    $objetoEdificio = [];
    foreach ($inquilinos as $row) {
        $objetoEdificio[$row['departamento']] = [
            "id" => $row['id'],
            "inquilino" => $row['inquilino'],
            "carnet" => $row['carnet'],
            "fono" => $row['whatsapp'],
            "alquiler" => (float)$row['alquiler'],
            "mantenimiento" => (float)$row['mantenimiento'],
            "limpieza" => (float)$row['limpieza'],
            "seguridad" => (float)$row['seguridad'],
            "agua" => (float)$row['agua'],
            "electricidad" => (float)$row['electricidad'],
            "totalMora" => (float)$row['total'],
            "estadoSheet" => $row['estado'] 
        ];
    }
    echo json_encode($objetoEdificio);
} catch (\PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
?>