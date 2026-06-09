let baseDatosEdificio = {};

function sincronizarConBaseDatos() {
    const loader = document.getElementById('loader');
    const panel = document.getElementById('panelPrincipal');
    const errorBanner = document.getElementById('errorBanner');
    const icon = document.getElementById('iconSync');
    
    loader.classList.remove('d-none');
    panel.style.opacity = '0.3';
    errorBanner.classList.add('d-none');
    icon.className = "bi bi-arrow-clockwise spinner-border spinner-border-sm me-1";

    fetch('api/obtener_inquilinos.php')
        .then(response => {
            if (!response.ok) throw new Error('Error al conectar con la API PHP');
            return response.json();
        })
        .then(datosDesdeMySQL => {
            loader.classList.add('d-none');
            panel.style.opacity = '1';
            icon.className = "bi bi-arrow-clockwise";
            
            baseDatosEdificio = datosDesdeMySQL;
            renderizarEdificio();
            ejecutarBusqueda(); 
        })
        .catch(err => {
            loader.classList.add('d-none');
            panel.style.opacity = '1';
            icon.className = "bi bi-arrow-clockwise";
            errorBanner.classList.remove('d-none');
            document.getElementById('errorMessage').innerText = "Error: " + err.message;
        });
}

function renderizarEdificio() {
    const contenedor = document.getElementById('contenedorPisos');
    contenedor.innerHTML = ""; 

    for (let p = 10; p >= 1; p--) {
        let row = document.createElement('div');
        row.className = 'piso-row';

        let label = document.createElement('div');
        label.className = 'piso-label';
        label.innerText = `Piso ${p}`;
        row.appendChild(label);

        let grid = document.createElement('div');
        grid.className = 'deptos-grid';

        for (let d = 1; d <= 4; d++) {
            let idDepto = p === 10 ? `100${d}` : `${p}0${d}`;
            let deptoData = baseDatosEdificio[String(idDepto)] || { estadoSheet: "Al día" };
            
            let claseColor = (deptoData.estadoSheet.trim() === "Con deuda") ? 'bg-con-deuda' : 'bg-al-dia';

            let btn = document.createElement('button');
            btn.className = `btn-depto ${claseColor}`;
            btn.id = `btn-depto-${idDepto}`;
            btn.innerText = idDepto;
            btn.onclick = () => mostrarDetalles(idDepto);

            grid.appendChild(btn);
        }
        row.appendChild(grid);
        contenedor.appendChild(row);
    }
}

function mostrarDetalles(idDepto) {
    let deptoData = baseDatosEdificio[String(idDepto)];
    if (!deptoData) return;

    document.getElementById('placeholderText').classList.add('d-none');
    document.getElementById('datosContenedor').classList.remove('d-none');

    document.getElementById('lblDepto').innerText = idDepto;
    document.getElementById('lblInquilino').innerText = deptoData.inquilino;
    document.getElementById('lblCarnet').innerText = deptoData.carnet;
    document.getElementById('valTotal').innerText = `${deptoData.totalMora} Bs.`;

    document.getElementById('valAlquiler').innerText = deptoData.alquiler > 0 ? `${deptoData.alquiler} Bs.` : 'Al día';
    document.getElementById('valMantenimiento').innerText = deptoData.mantenimiento > 0 ? `${deptoData.mantenimiento} Bs.` : 'Al día';
    document.getElementById('valLimpieza').innerText = deptoData.limpieza > 0 ? `${deptoData.limpieza} Bs.` : 'Al día';
    document.getElementById('valSeguridad').innerText = deptoData.seguridad > 0 ? `${deptoData.seguridad} Bs.` : 'Al día';
    document.getElementById('valAgua').innerText = deptoData.agua > 0 ? `${deptoData.agua} Bs.` : 'Al día';
    document.getElementById('valElectricidad').innerText = deptoData.electricidad > 0 ? `${deptoData.electricidad} Bs.` : 'Al día';

    // Guardar ID oculto en el modal de cobro
    document.getElementById('modal_id_inquilino').value = deptoData.id;
    document.getElementById('modal_total_pagar').value = deptoData.totalMora;

    const badge = document.getElementById('badgeEstado');
    const btnNotif = document.getElementById('btnNotificar');
    const btnCobrar = document.getElementById('btnCobrar');

    fetch('api/verificar_sesion.php')
    .then(res => res.json())
    .then(data => {
        const esAdmin = data.autenticado; // true o false

    if (deptoData.estadoSheet.trim() === "Con deuda") {
        badge.innerText = "Con deuda";
        badge.className = "badge bg-danger fs-6 px-3 py-2";
        btnNotif.classList.toggle('d-none', !esAdmin);
        btnCobrar.classList.toggle('d-none', !esAdmin);
        
        // Le pasamos los datos exactos del inquilino seleccionado
        btnNotif.onclick = () => enviarRecordatorioWhatsApp(deptoData.inquilino, idDepto, deptoData.totalMora, deptoData.fono);
    } else {
        badge.innerText = "Al día";
        badge.className = "badge bg-success fs-6 px-3 py-2";
        btnNotif.classList.add('d-none');
        btnCobrar.classList.add('d-none');
    }
});
}

function ejecutarBusqueda() {
    let valorBusqueda = document.getElementById('inputBuscador').value.trim();
    
    fetch(`api/buscar_inquilino.php?term=${encodeURIComponent(valorBusqueda)}`)
        .then(res => res.json())
        .then(deptosFiltrados => {
            document.querySelectorAll('.btn-depto').forEach(btn => {
                let numeroDepto = btn.innerText;
                if (deptosFiltrados.includes(numeroDepto)) {
                    btn.classList.remove('filtrado-oculto');
                } else {
                    btn.classList.add('filtrado-oculto');
                }
            });
        });
}

function abrirModalPago() {
    let depto = document.getElementById('lblDepto').innerText;
    let total = document.getElementById('modal_total_pagar').value;
    document.getElementById('pagoModalLabel').innerText = `Registrar Pago - Depto ${depto}`;
    document.getElementById('inputMontoRecibido').value = total;
    
    let modal = new bootstrap.Modal(document.getElementById('pagoModal'));
    modal.show();
}

function guardarPago() {
    let formData = new FormData(document.getElementById('formRegistroPago'));

    fetch('api/registrar_pago.php', {
        method: 'POST',
        body: formData
    })
    .then(res => res.json())
    .then(res => {
        if(res.success) {
            alert(res.message);
            bootstrap.Modal.getInstance(document.getElementById('pagoModal')).hide();
            sincronizarConBaseDatos();
            document.getElementById('placeholderText').classList.remove('d-none');
            document.getElementById('datosContenedor').classList.add('d-none');
        } else {
            alert("Error: " + res.message);
        }
    });
}



// ========= LÓGICA DE LOGIN Y SESIONES =========

function abrirPanelAdmin() {
    fetch('api/verificar_sesion.php')
    .then(res => res.json())
    .then(data => {
        if(data.autenticado) {
            mostrarPanelCRUD();
        } else {
            document.getElementById('modalLogin').style.display = 'flex';
        }
    });
}

function procesarLogin() {
    const pass = document.getElementById('inputPassword').value;
    fetch('api/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pass })
    })
    .then(res => {
        if(!res.ok) throw new Error('Contraseña incorrecta');
        return res.json();
    })
    .then(data => {
        cerrarModal('modalLogin');
        mostrarPanelCRUD();
        document.getElementById('inputPassword').value = ''; // Limpiar contraseña por seguridad
    })
    .catch(err => alert(err.message));
}

function cerrarSesion() {
    fetch('api/logout.php')
    .then(res => res.json())
    .then(data => {
        if(data.success) {
            document.getElementById('panelAdminPrincipal').style.display = 'none';
            alert("Sesión cerrada correctamente.");
        }
    })
    .catch(err => console.error("Error al cerrar sesión:", err));
}

// ========= CRUD INQUILINOS =========

function mostrarPanelCRUD() {
    document.getElementById('panelAdminPrincipal').style.display = 'block';
    cargarTablaCRUD();
}

function cargarTablaCRUD() {
    fetch('api/obtener_inquilinos.php')
    .then(res => res.json())
    .then(data => {
        const tbody = document.getElementById('tablaInquilinosCRUD');
        tbody.innerHTML = '';
        
        Object.entries(data).forEach(([depto, i]) => {
            let badgeClass = i.estadoSheet.trim() === 'Con deuda' ? 'bg-danger' : 'bg-success';
            
            tbody.innerHTML += `
                <tr style="border-bottom: 1px solid #eee;">
                    <td style="padding:12px;" class="fw-bold">${depto}</td>
                    <td style="padding:12px;">${i.inquilino}</td>
                    <td style="padding:12px;">${i.carnet}</td>
                    <td style="padding:12px;">${i.fono || '-'}</td>
                    <td style="padding:12px;"><span class="badge ${badgeClass}">${i.estadoSheet}</span></td>
                    <td style="padding:12px; text-align:center;">
                        <button onclick="editarInquilino(${i.id}, '${depto}', '${i.inquilino}', '${i.carnet}', '${i.fono}')" class="btn btn-sm btn-warning">✏️</button>
                        <button onclick="eliminarInquilino(${i.id})" class="btn btn-sm btn-danger">🗑️</button>
                    </td>
                </tr>
            `;
        });
    });
}

function abrirModalInquilino() {
    document.getElementById('crud_id').value = "0";
    document.getElementById('crud_depto').value = "";
    document.getElementById('crud_nombre').value = "";
    document.getElementById('crud_ci').value = "";
    document.getElementById('crud_whatsapp').value = "";
    new bootstrap.Modal(document.getElementById('modalInquilino')).show();
}

function editarInquilino(id, depto, nombre, carnet, fono) {
    document.getElementById('crud_id').value = id;
    document.getElementById('crud_depto').value = depto;
    document.getElementById('crud_nombre').value = nombre;
    document.getElementById('crud_ci').value = carnet;
    document.getElementById('crud_whatsapp').value = fono;
    new bootstrap.Modal(document.getElementById('modalInquilino')).show();
}

function guardarInquilino() {
    const payload = {
        id: document.getElementById('crud_id').value,
        departamento: document.getElementById('crud_depto').value,
        inquilino: document.getElementById('crud_nombre').value,
        carnet: document.getElementById('crud_ci').value,
        whatsapp: document.getElementById('crud_whatsapp').value
    };

    fetch('api/crud_inquilinos.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        alert(data.message);
        bootstrap.Modal.getInstance(document.getElementById('modalInquilino')).hide();
        cargarTablaCRUD(); 
        sincronizarConBaseDatos(); 
    });
}

function eliminarInquilino(id) {
    if(confirm("¿Seguro que deseas eliminar este registro?")) {
        fetch(`api/crud_inquilinos.php?id=${id}`, { method: 'DELETE' })
        .then(res => res.json())
        .then(data => {
            alert(data.message);
            cargarTablaCRUD();
            sincronizarConBaseDatos();
        });
    }
}

function generarReportePDF() {
    // Usamos directamente baseDatosEdificio que ya cargaste al inicio
    const data = Object.values(baseDatosEdificio);
    
    if (data.length === 0) {
        alert("No hay datos para generar el reporte.");
        return;
    }

    const ventanaReporte = window.open('', '_blank');
    let tablaHTML = `
        <html><head><title>Reporte Edificio</title></head><body>
        <h2>Reporte General de Cuentas</h2>
        <p>Fecha: ${new Date().toLocaleDateString()}</p>
        <table border="1" cellpadding="8" style="border-collapse:collapse; width:100%;">
            <tr style="background:#f2f2f2;">
                <th>Depto</th><th>Inquilino</th><th>Mora (Bs.)</th>
            </tr>`;
    
    let totalMora = 0;
    data.forEach(item => {
        // Aseguramos que los valores sean números
        let mora = parseFloat(item.totalMora || 0);
        totalMora += mora;
        tablaHTML += `<tr>
            <td>${item.departamento || '---'}</td>
            <td>${item.inquilino}</td>
            <td>${mora.toFixed(2)} Bs.</td>
        </tr>`;
    });

    tablaHTML += `
            <tr style="font-weight:bold; background:#eaf2f8;">
                <td colspan="2" style="text-align:right;">Total General:</td>
                <td>${totalMora.toFixed(2)} Bs.</td>
            </tr>
        </table></body></html>`;
        
    ventanaReporte.document.write(tablaHTML);
    ventanaReporte.document.close();
    setTimeout(() => { ventanaReporte.print(); }, 500); // Pequeña espera para cargar estilos
}

function cerrarModal(id) {
    document.getElementById(id).style.display = 'none';
}

function subirQR() {
    let formData = new FormData();
    formData.append('qr_file', document.getElementById('qr_file').files[0]);

    fetch('api/subir_qr.php', { method: 'POST', body: formData })
    .then(res => res.json())
    .then(data => {
        if(data.success) alert("QR actualizado correctamente");
    });
}

// Modificamos la función de WhatsApp para incluir el enlace
function enviarRecordatorioWhatsApp(nombreInquilino, nroDepartamento, montoMora, telefonoInquilino) {
    const telefono = telefonoInquilino || "59176666666";
    // Construimos la URL completa de tu servidor donde está el QR
    const urlQR = window.location.origin + "/uploads/qr_pago.jpg";
    
    const mensaje = `Estimado(a) *${nombreInquilino}*,\n` +
                    `Depto *${nroDepartamento}*, mora de *${montoMora} Bs.*\n\n` +
                    `Puede realizar su pago mediante este QR:\n${urlQR}\n\n` +
                    `Por favor, envíe el comprobante al realizar el pago.`;

    const url = `https://api.whatsapp.com/send?phone=${telefono}&text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
}

window.onload = function() {
    sincronizarConBaseDatos();
};