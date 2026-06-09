<?php
header('Content-Type: application/json');
require_once 'conexion.php';

session_start();
if (!isset($_SESSION['admin_autenticado'])) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id_inquilino = $_POST['id_inquilino'] ?? null;
    $monto_recibido = floatval($_POST['monto_recibido'] ?? 0);
    
    if (!$id_inquilino) {
        echo json_encode(["success" => false, "message" => "ID Inquilino requerido."]);
        exit;
    }

    try {
        $pdo->beginTransaction();

        // 1. Obtener deudas actuales del inquilino
        $stmt = $pdo->prepare("SELECT * FROM inquilinos WHERE id = ?");
        $stmt->execute([$id_inquilino]);
        $inq = $stmt->fetch();

        if (!$inq) {
            throw new Exception("Inquilino no encontrado.");
        }

        $total_deuda = (float)$inq['total'];
        $diferencia = $total_deuda - $monto_recibido;
        $nuevo_estado = ($diferencia <= 0) ? 'Al día' : 'Con deuda';

        // 2. Insertar en el historial de pagos
        $sql_pago = "INSERT INTO pagos (id_inquilino, fecha_pago, alquiler, mantenimiento, limpieza, seguridad, agua, electricidad, total, monto_recibido, diferencia, estado) 
                     VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        $stmt_pago = $pdo->prepare($sql_pago);
        $stmt_pago->execute([
            $id_inquilino, $inq['alquiler'], $inq['mantenimiento'], $inq['limpieza'], 
            $inq['seguridad'], $inq['agua'], $inq['electricidad'], $total_deuda, 
            $monto_recibido, $diferencia, $nuevo_estado
        ]);

        // 3. Actualizar tabla inquilinos (si paga completo, se limpian los conceptos de deuda)
        if ($nuevo_estado === 'Al día') {
            $sql_upd = "UPDATE inquilinos SET alquiler=0, mantenimiento=0, limpieza=0, seguridad=0, agua=0, electricidad=0, monto_recibido=?, diferencia=0, estado='Al día' WHERE id=?";
            $stmt_upd = $pdo->prepare($sql_upd);
            $stmt_upd->execute([$monto_recibido, $id_inquilino]);
        } else {
            $sql_upd = "UPDATE inquilinos SET monto_recibido=?, diferencia=?, estado='Con deuda' WHERE id=?";
            $stmt_upd = $pdo->prepare($sql_upd);
            $stmt_upd->execute([$monto_recibido, $diferencia, $id_inquilino]);
        }

        $pdo->commit();
        echo json_encode(["success" => true, "message" => "Pago registrado correctamente."]);

    } catch (Exception $e) {
        $pdo->rollBack();
        echo json_encode(["success" => false, "message" => $e->getMessage()]);
    }
}
?>