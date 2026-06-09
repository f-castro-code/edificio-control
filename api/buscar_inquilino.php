<?php
header('Content-Type: application/json');
require_once 'conexion.php';

$term = isset($_GET['term']) ? trim($_GET['term']) : '';

try {
    if ($term === '') {
        $stmt = $pdo->query("SELECT departamento FROM inquilinos");
        echo json_encode($stmt->fetchAll(PDO::FETCH_COLUMN));
    } else {
        $stmt = $pdo->prepare("SELECT departamento FROM inquilinos WHERE inquilino LIKE ? OR departamento LIKE ?");
        $stmt->execute(["%$term%", "%$term%"]);
        echo json_encode($stmt->fetchAll(PDO::FETCH_COLUMN));
    }
} catch (\PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => $e->getMessage()]);
}
?>