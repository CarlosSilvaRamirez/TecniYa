export default function LoginPage() {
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
          Inicia sesión
        </h1>
        <p
          style={{
            color: "var(--color-text-secondary)",
            marginBottom: "1.5rem",
          }}
        >
          Ingresa a tu cuenta de Yasta.
        </p>

        <form
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <input
            type="email"
            placeholder="Correo electrónico"
            id="login-email"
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
            id="login-password"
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
          <button type="submit" className="btn btn-primary" id="login-submit">
            Entrar
          </button>
        </form>

        <p style={{ marginTop: "1.5rem", color: "var(--color-text-muted)" }}>
          ¿No tienes cuenta?{" "}
          <a href="/auth/registro">Regístrate gratis</a>
        </p>
      </div>
    </main>
  );
}
