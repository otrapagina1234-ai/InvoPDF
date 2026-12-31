import { ArrowLeft, Shield } from 'lucide-react';
import type { LanguageCode } from '../i18n/translations';

interface PrivacyPolicyViewProps {
  language?: LanguageCode;
  onBackToApp: () => void;
}

const CONTACT_EMAIL = 'otrapagina1234@gmail.com';

export function PrivacyPolicyView({ language = 'en', onBackToApp }: PrivacyPolicyViewProps) {
  const isEs = language === 'es';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-6 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{isEs ? 'Volver a InvoPDF' : 'Back to InvoPDF'}</span>
          </button>
        </div>

        <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5 leading-relaxed">
          {isEs ? (
            <>
              <header className="space-y-2 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  <span>Transparencia y RGPD</span>
                </div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  Política de Privacidad — InvoPDF
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Última actualización: diciembre de 2026 · Responsable: AMP77 Apps · Contacto:{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="underline font-medium text-emerald-800 dark:text-emerald-400"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </p>
              </header>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  1. Almacenamiento 100 % local en tu dispositivo
                </h2>
                <p>
                  InvoPDF funciona íntegramente en el dispositivo del usuario mediante almacenamiento local del navegador y WebView (localStorage e IndexedDB). No operamos servidores propios para recopilar, almacenar ni procesar tus datos fiscales, logotipos, presupuestos, facturas ni listas de clientes.
                </p>
                <p>
                  La generación de documentos PDF A4 y la exportación a CSV se realizan de forma local dentro del propio dispositivo. Puedes exportar e importar copias de seguridad en formato JSON en cualquier momento bajo tu exclusivo control.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  2. Permisos del dispositivo
                </h2>
                <p>
                  InvoPDF no solicita ni accede a permisos sensibles como ubicación GPS, agenda de contactos del sistema, micrófono ni cámara en segundo plano. Únicamente utiliza el selector estándar del sistema cuando el usuario elige voluntariamente una imagen para su logotipo o guarda/comparte un PDF generado.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  3. Publicidad y consentimiento RGPD (Google AdMob y UMP)
                </h2>
                <p>
                  En la versión gratuita de Android se muestran anuncios gestionados por Google AdMob (banners adaptables, intersticiales puntuales y anuncios bonificados opcionales). Para usuarios del Espacio Económico Europeo, Reino Unido y Suiza, la app integra Google User Messaging Platform (UMP) para solicitar y gestionar el consentimiento antes de mostrar anuncios.
                </p>
                <p>
                  Puedes modificar o revocar tu consentimiento en cualquier momento desde Ajustes dentro de la app Android, o restablecer tu ID de publicidad en Ajustes de Android → Privacidad → Anuncios.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  4. Compras y cancelación de suscripciones (Google Play Billing)
                </h2>
                <p>
                  Las suscripciones a InvoPDF Pro se procesan exclusivamente a través de Google Play Store. InvoPDF no almacena ni accede a datos bancarios ni tarjetas de pago.
                </p>
                <p>
                  Para cancelar o anular tu suscripción Pro en cualquier momento: abre Google Play Store → tu foto de perfil → Pagos y suscripciones → Suscripciones → InvoPDF → Cancelar suscripción.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  5. Eliminación de cuenta, datos y derechos RGPD
                </h2>
                <p>
                  InvoPDF no crea cuentas de usuario ni guarda datos personales en servidores externos. Puedes eliminar el 100 % de tus datos de forma inmediata eliminando documentos dentro de la app, borrando el almacenamiento de la app en los ajustes de Android o desinstalando InvoPDF.
                </p>
                <p>
                  Si nos escribiste por correo de soporte o deseas ejercer tus derechos de acceso, rectificación, supresión o eliminación de cualquier comunicación previa, envía un correo a{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="underline font-medium text-emerald-800 dark:text-emerald-400"
                  >
                    {CONTACT_EMAIL}
                  </a>{' '}
                  con el asunto «Solicitud de eliminación de datos — InvoPDF». Atendemos todas las solicitudes en un plazo máximo de 30 días.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  6. Compartición por WhatsApp y terceros
                </h2>
                <p>
                  Cuando pulsas «Enviar por WhatsApp» o «Compartir PDF», el documento se entrega directamente a la aplicación elegida mediante la función nativa del sistema operativo (Web Share API o Android FileProvider), sin intermediación de servidores externos.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  7. Control antifraude, menores y cambios
                </h2>
                <p>
                  Para proteger el límite gratuito mensual frente a manipulaciones o reinstalaciones repetidas, la versión Android puede guardar un contador numérico anónimo cifrado mediante Google Play Block Store y EncryptedSharedPreferences. No contiene datos de clientes ni facturas.
                </p>
                <p>
                  InvoPDF no está dirigida a menores de 13 años (ni menores de 16 años en el EEE) y no recopila conscientemente datos de menores. Si actualizamos esta política, publicaremos la nueva versión con la fecha actualizada en esta misma página.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  8. Aviso sobre asesoría fiscal
                </h2>
                <p>
                  InvoPDF es una herramienta de generación y gestión de presupuestos y facturas en PDF y no sustituye asesoría fiscal, contable ni legal oficial.
                </p>
              </section>
            </>
          ) : (
            <>
              <header className="space-y-2 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  <span>Transparency & GDPR</span>
                </div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  Privacy Policy — InvoPDF
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Last updated: December 2026 · Controller: AMP77 Apps · Contact:{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="underline font-medium text-emerald-800 dark:text-emerald-400"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </p>
              </header>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  1. 100% Local On-Device Storage
                </h2>
                <p>
                  InvoPDF operates entirely on your device using local browser and WebView storage (localStorage and IndexedDB). We do not operate proprietary servers to collect, store, or process your tax details, business logo, quotes, invoices, or client lists.
                </p>
                <p>
                  A4 PDF generation and CSV exports run locally on your device. You can export and import JSON backups at any time under your sole control.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  2. Device Permissions
                </h2>
                <p>
                  InvoPDF does not request or access sensitive permissions such as GPS location, system contacts, microphone, or background camera. It only opens the standard system picker when you voluntarily choose a business logo image or save/share a generated PDF.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  3. Advertising & GDPR Consent (Google AdMob & UMP)
                </h2>
                <p>
                  The free Android version displays ads served by Google AdMob (adaptive banners, occasional interstitials, and optional rewarded ads). For users in the EEA, UK, and Switzerland, the app integrates Google User Messaging Platform (UMP) to request and manage GDPR consent before displaying ads.
                </p>
                <p>
                  You can update or withdraw your consent anytime from Settings inside the Android app, or reset your advertising ID under Android Settings → Privacy → Ads.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  4. Purchases & Subscription Cancellation (Google Play Billing)
                </h2>
                <p>
                  InvoPDF Pro subscriptions are processed exclusively through Google Play Store. InvoPDF never stores or accesses your bank account or payment card details.
                </p>
                <p>
                  To cancel your Pro subscription at any time: open Google Play Store → Profile icon → Payments & subscriptions → Subscriptions → InvoPDF → Cancel subscription.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  5. Account & Data Deletion / GDPR Rights
                </h2>
                <p>
                  InvoPDF does not create user accounts or store personal records on external servers. You can delete 100% of your app data immediately by deleting documents in the app, clearing app storage in Android Settings, or uninstalling InvoPDF.
                </p>
                <p>
                  If you previously contacted us by email or wish to exercise your privacy rights (access, rectification, or erasure of support communications), email{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="underline font-medium text-emerald-800 dark:text-emerald-400"
                  >
                    {CONTACT_EMAIL}
                  </a>{' '}
                  with subject &quot;Data Deletion Request — InvoPDF&quot;. All requests are handled within 30 days.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  6. Sharing via WhatsApp & Third Parties
                </h2>
                <p>
                  When you tap &quot;Send via WhatsApp&quot; or &quot;Share PDF&quot;, the document is handed directly to the app you choose using the operating system&apos;s native share feature (Web Share API or Android FileProvider), with no external server involved.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  7. Quota Integrity, Children&apos;s Privacy & Changes
                </h2>
                <p>
                  To protect the free monthly quota against tampering or repeated reinstalls, the Android app may store an anonymous encrypted numeric counter via Google Play Block Store and EncryptedSharedPreferences. It contains usage counters only—no client or invoice data.
                </p>
                <p>
                  InvoPDF is not directed at children under 13 (or under 16 in the EEA) and does not knowingly collect children&apos;s data. Any policy updates will be published on this page with an updated effective date.
                </p>
              </section>

              <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  8. Tax & Legal Disclaimer
                </h2>
                <p>
                  InvoPDF is a tool for creating and organizing PDF quotes and invoices and does not replace official tax, accounting, or legal advice.
                </p>
              </section>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
