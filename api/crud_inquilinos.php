<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['admin_autenticado']) || $_SESSION['admin_autenticado'] !== true) {
    http_response_code(403);
    echo json_encode(["status" => "error", "message" => "Acceso denegado"]);
    exit;
}

require_once 'conexion.php';

$metodo = $_SERVER['REQUEST_METHOD'];
$data = json_decode(file_get_contents('php://input'), true);

switch ($metodo) {
    case 'POST': // INSERTAR O ACTUALIZAR
        if (isset($data['id']) && $data['id'] > 0) {
            $stmt = $pdo->prepare("UPDATE inquilinos SET inquilino = ?, carnet = ?, whatsapp = ?, departamento = ? WHERE id = ?");
            $stmt->execute([$data['inquilino'], $data['carnet'], $data['whatsapp'], $data['departamento'], $data['id']]);
            echo json_encode(["message" => "Inquilino actualizado con éxito"]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO inquilinos (inquilino, carnet, whatsapp, departamento, numero, estado) VALUES (?, ?, ?, ?, ?, 'Al día')");
            $stmt->execute([$data['inquilino'], $data['carnet'], $data['whatsapp'], $data['departamento'], $data['departamento']]);
            echo json_encode(["message" => "Inquilino registrado con éxito"]);
        }
        break;

    case 'DELETE': // ELIMINAR
        $id = $_GET['id'] ?? 0;
        if ($id > 0) {
            $stmt = $pdo->prepare("DELETE FROM inquilinos WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(["message" => "Inquilino eliminado"]);
        } else {
            http_response_code(400);
            echo json_encode(["message" => "ID inválido"]);
        }
        break;
        
    default:
        http_response_code(405);
        echo json_encode(["message" => "Método no permitido"]);
        break;
}
?>