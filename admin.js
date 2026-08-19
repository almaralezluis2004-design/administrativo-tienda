// ==========================================
// CONFIGURACIÓN SUPABASE
// ==========================================

const SUPABASE_URL = "https://dlggzzeqqnbgxfxmtjba.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_5UXDHLVNWDmll7jzACWZCA_Z7dv6yJt";


// ==========================================
// ELEMENTOS DEL DOM
// ==========================================

const loginContainer = document.getElementById("login-container");
const adminPanel = document.getElementById("admin-panel");

const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");

const btnCerrarSesion =
    document.getElementById("btn-cerrar-sesion");

const btnNuevoProducto =
    document.getElementById("btn-nuevo-producto");

const btnCerrarModal =
    document.getElementById("btn-cerrar-modal");

const modalProducto =
    document.getElementById("modal-producto");

const productoForm =
    document.getElementById("producto-form");

const listaAdminProductos =
    document.getElementById("lista-admin-productos");


// ==========================================
// PETICIÓN A SUPABASE
// ==========================================

async function supabaseFetch(endpoint, opciones = {}) {

    const respuesta = await fetch(
        `${SUPABASE_URL}/rest/v1/${endpoint}`,
        {
            ...opciones,

            headers: {
                "apikey": SUPABASE_KEY,
                "Authorization":
                    `Bearer ${SUPABASE_KEY}`,

                "Content-Type":
                    "application/json",

                ...(opciones.headers || {})
            }
        }
    );

    return respuesta;
}


// ==========================================
// INICIAR SESIÓN
// ==========================================

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    loginMessage.textContent =
        "Iniciando sesión...";

    try {

        const respuesta = await fetch(
            `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
            {
                method: "POST",

                headers: {
                    "apikey": SUPABASE_KEY,
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                datos.error_description ||
                datos.msg ||
                "Correo o contraseña incorrectos."
            );
        }

        // Guardamos temporalmente la sesión
        localStorage.setItem(
            "supabase_access_token",
            datos.access_token
        );

        localStorage.setItem(
            "supabase_refresh_token",
            datos.refresh_token
        );

        localStorage.setItem(
            "supabase_user",
            JSON.stringify(datos.user)
        );

        mostrarPanel();

    } catch (error) {

        console.error(error);

        loginMessage.textContent =
            error.message;
    }

});


// ==========================================
// MOSTRAR PANEL
// ==========================================

function mostrarPanel() {

    loginContainer.style.display = "none";

    adminPanel.style.display = "block";

    cargarProductos();
}


// ==========================================
// CERRAR SESIÓN
// ==========================================

btnCerrarSesion.addEventListener(
    "click",
    function() {

        localStorage.removeItem(
            "supabase_access_token"
        );

        localStorage.removeItem(
            "supabase_refresh_token"
        );

        localStorage.removeItem(
            "supabase_user"
        );

        adminPanel.style.display = "none";

        loginContainer.style.display = "flex";

        loginForm.reset();

    }
);


// ==========================================
// COMPROBAR SESIÓN AL ABRIR
// ==========================================

function comprobarSesion() {

    const token =
        localStorage.getItem(
            "supabase_access_token"
        );

    if (token) {

        mostrarPanel();

    }

}

comprobarSesion();


// ==========================================
// CARGAR PRODUCTOS
// ==========================================

async function cargarProductos() {

    listaAdminProductos.innerHTML =
        "<p>Cargando productos...</p>";

    try {

        const token =
            localStorage.getItem(
                "supabase_access_token"
            );

        const respuesta =
            await supabaseFetch(
                "productos?select=*&order=id.desc",
                {
                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        if (!respuesta.ok) {

            const error =
                await respuesta.text();

            throw new Error(error);
        }

        const productos =
            await respuesta.json();

        mostrarProductos(productos);

    } catch (error) {

        console.error(
            "Error cargando productos:",
            error
        );

        listaAdminProductos.innerHTML =
            "<p>No se pudieron cargar los productos.</p>";
    }

}


// ==========================================
// MOSTRAR PRODUCTOS
// ==========================================

function mostrarProductos(productos) {

    listaAdminProductos.innerHTML = "";

    if (productos.length === 0) {

        listaAdminProductos.innerHTML =
            "<p>No hay productos registrados.</p>";

        return;
    }

    productos.forEach(producto => {

        const tarjeta =
            document.createElement("div");

        tarjeta.className =
            "producto-admin";

        let imagenHTML = "";

        if (producto.imagenes) {

            imagenHTML = `
                <img
                    src="${producto.imagenes}"
                    alt="${producto.nombre}"
                >
            `;

        } else {

            imagenHTML = `
                <div
                    style="
                        height:220px;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        background:#f5f5f5;
                    "
                >
                    Sin imagen
                </div>
            `;
        }

        tarjeta.innerHTML = `

            ${imagenHTML}

            <div class="producto-info">

                <h3>
                    ${producto.nombre || "Sin nombre"}
                </h3>

                <p>
                    Marca:
                    ${producto.marca || "Sin marca"}
                </p>

                <p>
                    Categoría:
                    ${producto.categoria || "Sin categoría"}
                </p>

                <p>
                    Precio:
                    $${formatearPrecio(producto.precio)}
                </p>

                ${
                    producto.en_oferta
                    ?
                    `<p>
                        Oferta:
                        $${formatearPrecio(
                            producto.precio_oferta
                        )}
                    </p>`
                    :
                    ""
                }

                <div class="producto-acciones">

                    <button
                        class="btn-editar"
                        onclick="editarProducto(${producto.id})"
                    >
                        ✏️ Editar
                    </button>

                    <button
                        class="btn-eliminar"
                        onclick="eliminarProducto(${producto.id})"
                    >
                        🗑️ Eliminar
                    </button>

                </div>

            </div>
        `;

        listaAdminProductos.appendChild(tarjeta);

    });

}


// ==========================================
// FORMATEAR PRECIO
// ==========================================

function formatearPrecio(precio) {

    return Number(precio || 0)
        .toLocaleString("es-CO");

}


// ==========================================
// ABRIR NUEVO PRODUCTO
// ==========================================

btnNuevoProducto.addEventListener(
    "click",
    function() {

        productoForm.reset();

        document.getElementById(
            "producto-id"
        ).value = "";

        document.getElementById(
            "titulo-formulario"
        ).textContent =
            "Nuevo producto";

        modalProducto.style.display =
            "flex";

    }
);


// ==========================================
// CERRAR MODAL
// ==========================================

btnCerrarModal.addEventListener(
    "click",
    function() {

        modalProducto.style.display =
            "none";

    }
);


// ==========================================
// EDITAR PRODUCTO
// ==========================================

async function editarProducto(id) {

    try {

        const token =
            localStorage.getItem(
                "supabase_access_token"
            );

        const respuesta =
            await supabaseFetch(
                `productos?id=eq.${id}&select=*`,
                {
                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        const productos =
            await respuesta.json();

        if (!productos.length) {

            alert(
                "No se encontró el producto."
            );

            return;
        }

        const producto =
            productos[0];

        document.getElementById(
            "producto-id"
        ).value = producto.id;

        document.getElementById(
            "producto-nombre"
        ).value =
            producto.nombre || "";

        document.getElementById(
            "producto-marca"
        ).value =
            producto.marca || "";

        document.getElementById(
            "producto-categoria"
        ).value =
            producto.categoria || "";

        document.getElementById(
            "producto-genero"
        ).value =
            producto.genero || "Mujeres";

        document.getElementById(
            "producto-precio"
        ).value =
            producto.precio || "";

        document.getElementById(
            "producto-precio-oferta"
        ).value =
            producto.precio_oferta || "";

        document.getElementById(
            "producto-en-oferta"
        ).checked =
            producto.en_oferta || false;

        document.getElementById(
            "producto-descripcion"
        ).value =
            producto.descripcion || "";

        document.getElementById(
            "titulo-formulario"
        ).textContent =
            "Editar producto";

        modalProducto.style.display =
            "flex";

    } catch (error) {

        console.error(error);

        alert(
            "No se pudo cargar el producto."
        );
    }

}


// ==========================================
// GUARDAR PRODUCTO
// ==========================================

productoForm.addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const id =
            document.getElementById(
                "producto-id"
            ).value;

        const nombre =
            document.getElementById(
                "producto-nombre"
            ).value.trim();

        const marca =
            document.getElementById(
                "producto-marca"
            ).value.trim();

        const categoria =
            document.getElementById(
                "producto-categoria"
            ).value.trim();

        const genero =
            document.getElementById(
                "producto-genero"
            ).value;

        const precio =
            Number(
                document.getElementById(
                    "producto-precio"
                ).value
            );

        const precioOfertaValor =
            document.getElementById(
                "producto-precio-oferta"
            ).value;

        const precio_oferta =
            precioOfertaValor === ""
            ?
            null
            :
            Number(precioOfertaValor);

        const en_oferta =
            document.getElementById(
                "producto-en-oferta"
            ).checked;

        const descripcion =
            document.getElementById(
                "producto-descripcion"
            ).value.trim();

        const archivoImagen =
            document.getElementById(
                "producto-imagen"
            ).files[0];

        try {

            const token =
                localStorage.getItem(
                    "supabase_access_token"
                );

            // ==========================
            // IMAGEN
            // ==========================

            let urlImagen = null;

            if (archivoImagen) {

                const nombreArchivo =
                    `${Date.now()}-${archivoImagen.name}`
                        .replace(/\s+/g, "-");

                const subida =
                    await fetch(
                        `${SUPABASE_URL}/storage/v1/object/productos/${nombreArchivo}`,
                        {
                            method: "POST",

                            headers: {
                                "apikey":
                                    SUPABASE_KEY,

                                "Authorization":
                                    `Bearer ${token}`,

                                "Content-Type":
                                    archivoImagen.type
                            },

                            body: archivoImagen
                        }
                    );

                if (!subida.ok) {

                    const error =
                        await subida.text();

                    throw new Error(
                        "Error subiendo imagen: " +
                        error
                    );
                }

                urlImagen =
                    `${SUPABASE_URL}/storage/v1/object/public/productos/${nombreArchivo}`;
            }


            // ==========================
            // DATOS DEL PRODUCTO
            // ==========================

            const producto = {

                nombre,
                marca,
                categoria,
                genero,
                precio,
                precio_oferta,
                en_oferta,
                descripcion
            };

            if (urlImagen) {

                producto.imagenes =
                    urlImagen;

            }


            // ==========================
            // INSERTAR
            // ==========================

            if (!id) {

                const respuesta =
                    await supabaseFetch(
                        "productos",
                        {
                            method: "POST",

                            headers: {
                                "Authorization":
                                    `Bearer ${token}`,

                                "Prefer":
                                    "return=representation"
                            },

                            body:
                                JSON.stringify(
                                    producto
                                )
                        }
                    );

                if (!respuesta.ok) {

                    const error =
                        await respuesta.text();

                    throw new Error(error);
                }

            }

            // ==========================
            // ACTUALIZAR
            // ==========================

            else {

                const respuesta =
                    await supabaseFetch(
                        `productos?id=eq.${id}`,
                        {
                            method: "PATCH",

                            headers: {
                                "Authorization":
                                    `Bearer ${token}`
                            },

                            body:
                                JSON.stringify(
                                    producto
                                )
                        }
                    );

                if (!respuesta.ok) {

                    const error =
                        await respuesta.text();

                    throw new Error(error);
                }

            }


            alert(
                "Producto guardado correctamente."
            );

            modalProducto.style.display =
                "none";

            productoForm.reset();

            cargarProductos();

        } catch (error) {

            console.error(error);

            alert(
                "Error guardando producto:\n" +
                error.message
            );

        }

    }
);


// ==========================================
// ELIMINAR PRODUCTO
// ==========================================

async function eliminarProducto(id) {

    const confirmar =
        confirm(
            "¿Seguro que quieres eliminar este producto?"
        );

    if (!confirmar) {
        return;
    }

    try {

        const token =
            localStorage.getItem(
                "supabase_access_token"
            );

        const respuesta =
            await supabaseFetch(
                `productos?id=eq.${id}`,
                {
                    method: "DELETE",

                    headers: {
                        "Authorization":
                            `Bearer ${token}`
                    }
                }
            );

        if (!respuesta.ok) {

            const error =
                await respuesta.text();

            throw new Error(error);
        }

        alert(
            "Producto eliminado correctamente."
        );

        cargarProductos();

    } catch (error) {

        console.error(error);

        alert(
            "No se pudo eliminar el producto:\n" +
            error.message
        );

    }

}