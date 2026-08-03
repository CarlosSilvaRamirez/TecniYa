import styles from "./page.module.css";

const TRADES = [
  {
    icon: "⚡",
    name: "Electricista",
    desc: "Instalaciones, reparaciones y cortos circuitos",
  },
  {
    icon: "🔧",
    name: "Gasfitero",
    desc: "Tuberías, fugas, instalaciones sanitarias",
  },
  {
    icon: "🎨",
    name: "Pintor",
    desc: "Interiores, exteriores y acabados especiales",
  },
  {
    icon: "❄️",
    name: "Aire Acondicionado",
    desc: "Instalación, mantenimiento y reparación",
  },
  {
    icon: "🪚",
    name: "Carpintero",
    desc: "Muebles a medida, reparaciones y puertas",
  },
  {
    icon: "🧱",
    name: "Albañil",
    desc: "Construcción, remodelación y acabados",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Describe tu problema",
    desc: "Cuéntanos qué necesitas, sube fotos si quieres. Nuestra IA clasifica tu solicitud.",
  },
  {
    number: "02",
    title: "Conectamos al mejor técnico",
    desc: "Buscamos técnicos verificados cerca de ti. En minutos tendrás uno asignado.",
  },
  {
    number: "03",
    title: "Pago seguro",
    desc: "Paga con Mercado Pago. Retenemos el dinero hasta que confirmes que el trabajo fue bien.",
  },
];

const STATS = [
  { value: "500+", label: "Técnicos verificados" },
  { value: "< 15min", label: "Tiempo promedio de match" },
  { value: "4.8★", label: "Calificación promedio" },
  { value: "100%", label: "Pago protegido" },
];

export default function Home() {
  return (
    <>
      {/* Header */}
      <header className={styles.header} id="header">
        <div className={`container ${styles.headerInner}`}>
          <a href="/" className={styles.logo} id="logo">
            <span className={styles.logoIcon}>⚡</span>
            Yasta
          </a>
          <nav className={styles.nav} id="main-nav">
            <a href="#servicios">Servicios</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="/auth/login" className="btn btn-primary" id="cta-login">
              Iniciar sesión
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className={styles.hero} id="hero">
        <div className={styles.heroBgOrbs}>
          <div className={styles.orbPrimary} />
          <div className={styles.orbAccent} />
        </div>
        <div className={`container ${styles.heroContent}`}>
          <div className={styles.heroText}>
            <span className="badge badge-primary animate-fade-in">
              🚀 Disponible en Piura
            </span>
            <h1 className="animate-fade-in-up">
              Tu técnico de confianza,{" "}
              <span className="gradient-text">a un tap</span>
            </h1>
            <p className={`${styles.heroSubtitle} animate-fade-in-up delay-200`}>
              Conectamos clientes con técnicos independientes verificados.
              Electricistas, gasfiteros, pintores y más — en minutos, con pago
              protegido.
            </p>
            <div className={`${styles.heroCtas} animate-fade-in-up delay-300`}>
              <a
                href="/auth/registro"
                className="btn btn-primary btn-lg"
                id="cta-hero-register"
              >
                Solicitar un técnico
              </a>
              <a
                href="/auth/registro?role=technician"
                className="btn btn-secondary btn-lg"
                id="cta-hero-technician"
              >
                Soy técnico
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className={styles.stats} id="stats">
        <div className={`container ${styles.statsGrid}`}>
          {STATS.map((stat) => (
            <div key={stat.label} className={styles.statCard}>
              <span className={styles.statValue}>{stat.value}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Servicios */}
      <section className={styles.services} id="servicios">
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="badge badge-primary">Servicios</span>
            <h2>Todos los rubros que necesitas</h2>
            <p className={styles.sectionSubtitle}>
              Técnicos especializados en cada área, listos para ir a tu
              domicilio.
            </p>
          </div>
          <div className={styles.servicesGrid}>
            {TRADES.map((trade, i) => (
              <div
                key={trade.name}
                className={`card ${styles.serviceCard}`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <span className={styles.serviceIcon}>{trade.icon}</span>
                <h3>{trade.name}</h3>
                <p>{trade.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section className={styles.howItWorks} id="como-funciona">
        <div className="container">
          <div className={styles.sectionHeader}>
            <span className="badge badge-primary">Proceso</span>
            <h2>Así de fácil funciona</h2>
          </div>
          <div className={styles.stepsGrid}>
            {STEPS.map((step) => (
              <div key={step.number} className={styles.stepCard}>
                <span className={styles.stepNumber}>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className={styles.ctaSection} id="cta-final">
        <div className={`container ${styles.ctaContent}`}>
          <h2>
            ¿Listo para resolver <span className="gradient-text">tu problema</span>?
          </h2>
          <p>
            Regístrate gratis y conecta con el técnico ideal en minutos.
          </p>
          <div className={styles.ctaButtons}>
            <a
              href="/auth/registro"
              className="btn btn-primary btn-lg"
              id="cta-final-register"
            >
              Empezar ahora — es gratis
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer} id="footer">
        <div className={`container ${styles.footerInner}`}>
          <div className={styles.footerBrand}>
            <span className={styles.logo}>
              <span className={styles.logoIcon}>⚡</span>
              Yasta
            </span>
            <p>Marketplace de técnicos a domicilio en Piura.</p>
          </div>
          <div className={styles.footerLinks}>
            <a href="#">Términos y condiciones</a>
            <a href="#">Privacidad</a>
            <a href="#">Contacto</a>
          </div>
          <p className={styles.footerCopy}>
            © 2026 Yasta. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </>
  );
}
