document.getElementById('cliente-form').addEventListener('submit', function(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const data = {};
    formData.forEach((value, key) => {
        data[key] = value;
    });

    console.log("Datos a enviar:", JSON.stringify(data)); // Añadir un registro de depuración

    fetch('https://script.google.com/macros/s/AKfycbxRB59BD_qty5J_9EgfOBTve1SaoyKzFpwRRSGF60-1L5YgxGcJzKxZPP1n_Nul1Gtn/exec', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    })
    .then(response => {
        console.log("Respuesta recibida:", response);
        return response.json();
    })
    .then(data => {
        if (data.status === 'success') {
            document.getElementById('status').innerText = 'Cliente registrado con éxito';
            document.getElementById('cliente-form').reset();
        } else {
            console.error('Error en el servidor:', data.message);
            document.getElementById('status').innerText = 'Hubo un error al registrar el cliente';
        }
    })
    .catch((error) => {
        console.error('Error en la solicitud fetch:', error);
        document.getElementById('status').innerText = 'Hubo un error al registrar el cliente';
    });
});
