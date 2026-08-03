export default function RegistroPage() {
  return (
    <main
      className="container"
      style={{
        paddingTop: "calc(var(--header-height) + 3rem)",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        className="card"
        style={{ maxWidth: 420, width: "100%", textAlign: "center" }}
      >
        <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
          Crea tu cuenta
        </h1>
        <p
          style={{
            color: "var(--color-text-secondary)",
            marginBottom: "1.5rem",
          }}
        >
          Únete a Yasta en segundos.
        </p>

        <form
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <input
            type="text"
            placeholder="Nombre completo"
            id="register-name"
            required
            style={{
              padding: "0.75rem 1rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-bg)",
              color: "var(--color-text)",
              fontSize: "1rem",
              fontFamily: "var(--font-sans)",
              outline: "none",
            }}
          />
          <input
            type="tel"
            placeholder="Número de celular"
            id="register-phone"
            required
            style={{
              padding: "0.75rem 1rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-bg)",
              color: "var(--color-text)",
              fontSize: "1rem",
              fontFamily: "var(--font-sans)",
              outline: "none",
            }}
          />
          <input
            type="email"
            placeholder="Correo electrónico"
            id="register-email"
            required
            style={{
              padding: "0.75rem 1rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-bg)",
              color: "var(--color-text)",
              fontSize: "1rem",
              fontFamily: "var(--font-sans)",
              outline: "none",
            }}
          />
          <input
            type="password"
            placeholder="Contraseña"
            id="register-password"
            required
            style={{
              padding: "0.75rem 1rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--color-border)",
              background: "var(--color-bg)",
              color: "var(--color-text)",
              fontSize: "1rem",
              fontFamily: "var(--font-sans)",
              outline: "none",
            }}
          />
          <button type="submit" className="btn btn-primary" id="register-submit">
            Registrarme
          </button>
        </form>

        <p style={{ marginTop: "1.5rem", color: "var(--color-text-muted)" }}>
          ¿Ya tienes cuenta?{" "}
          <a href="/auth/login">Inicia sesión</a>
        </p>
      </div>
    </main>
  );
}
