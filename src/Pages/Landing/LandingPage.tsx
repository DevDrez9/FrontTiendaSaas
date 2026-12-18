import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Eye } from "lucide-react";
import { PlanDemoShowcase, type PlanKey } from "../Demo/PlanDemoShowcase";
import "./LandingPage.css";

export default function LandingPage() {
  const [isAnnual, setIsAnnual] = useState(false);
  const [businessType, setBusinessType] = useState<"CATALOGO" | "MENU_DIGITAL">("CATALOGO");
  const [demoPlan, setDemoPlan] = useState<PlanKey>("avanzado");
  const location = useLocation();
  const esMenu = businessType === "MENU_DIGITAL";

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace("#", "");
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [location.hash]);

  const verDemoDePlan = (plan: PlanKey) => {
    setDemoPlan(plan);
    const el = document.getElementById("demo");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="landing-wrapper">
      <header className="landing-header">
        <div className="container landing-header-inner">
          <div className="logo-text">micatalogo</div>
          <div className="flex items-center gap-4">
            <a href="#demo" className="btn btn-secondary">
              <Eye size={16} /> Ver Demos
            </a>
            <Link to="/login" className="btn btn-primary">
              Iniciar Sesión
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-bg-glow"></div>
          <div className="container hero-content animate-slide-up">
            <h1 className="hero-title">
              Crea tu {esMenu ? "menú digital" : "tienda en línea"} en <span className="hero-title-highlight">minutos</span>
            </h1>
            <p className="hero-subtitle">
              {esMenu
                ? "Digitaliza la carta de tu restaurante, café o bar con QR por mesa, modificadores y pedidos al instante."
                : "Gestiona tus productos, categorías y ventas desde un panel de control intuitivo. Elige el plan que mejor se adapte a ti."}
            </p>
            <div className="hero-actions">
              <Link to={`/register?tipo=${businessType}`} className="btn btn-primary">
                Prueba gratis 1 mes
              </Link>
              <a href="#demo" className="btn btn-secondary">
                <Eye size={16} /> Probar Demo de Tiendas
              </a>
              <a href="#pricing" className="btn btn-secondary">
                Ver Planes
              </a>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="pricing-section">
          <div className="container">
            <h2 className="section-title">Planes Simples y Transparentes</h2>

            <div className="pricing-toggle-container" style={{ marginBottom: '1rem' }}>
              <div className="pricing-toggle">
                <button
                  className={businessType === 'CATALOGO' ? 'active-primary' : ''}
                  onClick={() => setBusinessType('CATALOGO')}
                >
                  🛍️ Tienda / Catálogo
                </button>
                <button
                  className={businessType === 'MENU_DIGITAL' ? 'active-primary' : ''}
                  onClick={() => setBusinessType('MENU_DIGITAL')}
                >
                  🍽️ Restaurante / Menú Digital
                </button>
              </div>
            </div>
            
            <div className="pricing-toggle-container">
              <div className="pricing-toggle">
                <button 
                  className={!isAnnual ? 'active' : ''}
                  onClick={() => setIsAnnual(false)}
                >
                  Mensual
                </button>
                <button 
                  className={isAnnual ? 'active-primary' : ''}
                  onClick={() => setIsAnnual(true)}
                >
                  Anual <span className="text-sm font-normal ml-1">(2 meses gratis)</span>
                </button>
              </div>
            </div>
            
            <div className="pricing-grid">
              {/* Basic Plan */}
              <div className="card pricing-card animate-slide-up">
                <h3 className="card-title">Plan Básico</h3>
                <p className="card-desc">
                  {esMenu
                    ? "Ideal para cafés o locales que necesitan un menú QR ágil y directo."
                    : "Ideal para pequeños comercios que necesitan un catálogo simple."}
                </p>
                <div className="price-tag">
                  Bs{esMenu ? (isAnnual ? '149.90' : '14.99') : (isAnnual ? '99.90' : '9.99')}<span>/{isAnnual ? 'año' : 'mes'}</span>
                </div>
                
                <ul className="features-list">
                  <li>Límite de 20 {esMenu ? "platillos" : "productos"}</li>
                  <li>1 imagen por {esMenu ? "platillo" : "producto"}</li>
                  {esMenu ? (
                    <>
                      <li>QR general y por mesa</li>
                      <li>Switch de disponible / agotado</li>
                    </>
                  ) : (
                    <li>Gestión de inventario</li>
                  )}
                </ul>
                
                <div className="pricing-card-actions">
                  <Link to={`/register?tipo=${businessType}`} className="btn btn-secondary w-full">
                    Empezar Básico
                  </Link>
                  <button
                    type="button"
                    className="btn-preview-plan"
                    onClick={() => verDemoDePlan("basico")}
                  >
                    <Eye size={15} /> Ver cómo se ve tu {esMenu ? "menú" : "tienda"}
                  </button>
                </div>
              </div>

              {/* Advanced Plan */}
              <div className="card pricing-card recommended animate-slide-up" style={{ animationDelay: '100ms' }}>
                <div className="pricing-badge">RECOMENDADO</div>
                <h3 className="card-title">Plan Avanzado</h3>
                <p className="card-desc">
                  {esMenu
                    ? "Para restaurantes que reciben pedidos en mesa, para llevar y delivery."
                    : "Para negocios que buscan una experiencia de compra completa."}
                </p>
                <div className="price-tag">
                  Bs{esMenu ? (isAnnual ? '349.90' : '34.99') : (isAnnual ? '299.90' : '29.99')}<span>/{isAnnual ? 'año' : 'mes'}</span>
                </div>
                
                <ul className="features-list">
                  <li>Límite de 40 {esMenu ? "platillos" : "productos"}</li>
                  <li>1 imagen por {esMenu ? "platillo" : "producto"}</li>
                  {esMenu ? (
                    <>
                      <li>Menú por secciones ordenadas y QR por mesa</li>
                      <li>Extras, tamaños y notas por platillo</li>
                    </>
                  ) : (
                    <>
                      <li>Tienda con diseño completo y categorías</li>
                      <li>Banners promocionales</li>
                    </>
                  )}
                </ul>
                
                <div className="pricing-card-actions">
                  <Link to={`/register?tipo=${businessType}`} className="btn btn-primary w-full">
                    Empezar Avanzado
                  </Link>
                  <button
                    type="button"
                    className="btn-preview-plan"
                    onClick={() => verDemoDePlan("avanzado")}
                  >
                    <Eye size={15} /> Ver cómo se ve tu {esMenu ? "menú" : "tienda"}
                  </button>
                </div>
              </div>

              {/* Profesional Plan */}
              <div className="card pricing-card animate-slide-up" style={{ animationDelay: '200ms' }}>
                <h3 className="card-title">Plan Profesional</h3>
                <p className="card-desc">
                  {esMenu
                    ? "Para restaurantes con carta amplia, múltiples sucursales o alta demanda."
                    : "Para marcas que necesitan mayor catálogo y mejor presentación visual."}
                </p>
                <div className="price-tag">
                  Bs{esMenu ? (isAnnual ? '649.90' : '64.99') : (isAnnual ? '599.90' : '59.99')}<span>/{isAnnual ? 'año' : 'mes'}</span>
                </div>
                
                <ul className="features-list">
                  <li>Todo lo del Plan Avanzado</li>
                  <li>{esMenu ? "Carta expandida (Hasta 80 platillos)" : "Catálogo expandido (Hasta 80 productos)"}</li>
                  <li>Múltiples imágenes (Max 4 por {esMenu ? "platillo" : "producto"})</li>
                  {esMenu ? (
                    <li>Etiquetas dietéticas y control de horarios</li>
                  ) : (
                    <li>Página de detalle interactiva de productos</li>
                  )}
                </ul>
                
                <div className="pricing-card-actions">
                  <Link to={`/register?tipo=${businessType}`} className="btn btn-secondary w-full">
                    Empezar Profesional
                  </Link>
                  <button
                    type="button"
                    className="btn-preview-plan"
                    onClick={() => verDemoDePlan("profesional")}
                  >
                    <Eye size={15} /> Ver cómo se ve tu {esMenu ? "menú" : "tienda"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Storefront Demo Section */}
        <section id="demo" className="demo-showcase-section">
          <div className="container">
            <div className="demo-section-header">
              <span className="demo-section-pill">VISTA PREVIA INTERACTIVA</span>
              <h2 className="section-title" style={{ marginBottom: "0.75rem" }}>
                Mira cómo se verá tu tienda según el plan que elijas
              </h2>
              <p className="demo-section-subtitle">
                Interactúa con los 3 diseños en tiempo real: prueba el catálogo simple del{" "}
                <strong>Plan Básico</strong>, los banners y categorías del{" "}
                <strong>Plan Avanzado</strong> o haz clic en un producto en el{" "}
                <strong>Plan Profesional</strong> para ver su galería de hasta 4 fotos.
              </p>
            </div>

            <PlanDemoShowcase selectedPlan={demoPlan} onSelectPlan={setDemoPlan} />
          </div>
        </section>
      </main>
    </div>
  );
}
