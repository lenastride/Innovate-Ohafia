// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  css: ['~/assets/main.css'],
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
    
  },
  runtimeConfig: {
    flutterwaveSecretKey: process.env.NUXT_FLUTTERWAVE_SECRET_KEY || '',
    flutterwaveWebhookHash: process.env.NUXT_FLUTTERWAVE_WEBHOOK_HASH || '',
    // These stay server-only and support both the newer NUXT_* names and the
    // older unprefixed Supabase names for compatibility.
    supabaseUrl: process.env.SUPABASE_URL || process.env.NUXT_SUPABASE_URL || '',
    // Named to match NUXT_SUPABASE_SERVICE_ROLE_KEY so Nuxt's automatic env
    // override does not replace it with the publishable NUXT_SUPABASE_KEY.
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY || process.env.NUXT_SUPABASE_KEY || process.env.SUPABASE_KEY || '',
    volunteersTable: process.env.NUXT_VOLUNTEERS_TABLE || 'volunteers',
    eventRegistrationsTable: process.env.NUXT_EVENT_REGISTRATIONS_TABLE || 'event_registrations',
    communityMembersTable: process.env.NUXT_COMMUNITY_MEMBERS_TABLE || 'members',
    keepaliveToken: process.env.NUXT_KEEPALIVE_TOKEN || '',
    resendApiKey: process.env.NUXT_RESEND_API_KEY || '',
    resendWebhookSecret: process.env.NUXT_RESEND_WEBHOOK_SECRET || process.env.RESEND_WEBHOOK_SECRET || '',
    resendForwardFromAddress: process.env.NUXT_RESEND_FORWARD_FROM_ADDRESS || 'info@innovateohafia.com',
    resendForwardTo: process.env.NUXT_RESEND_FORWARD_TO || 'innovateohafia@gmail.com',
    donationThankYouFrom: process.env.NUXT_DONATION_THANK_YOU_FROM || '',
    communityWelcomeFrom: process.env.NUXT_COMMUNITY_WELCOME_FROM || '',
    communityWhatsappGroupUrl: process.env.NUXT_COMMUNITY_WHATSAPP_GROUP_URL || '',
    contactRecipientEmail: process.env.NUXT_CONTACT_RECIPIENT_EMAIL || 'innovateohafia@gmail.com',
    contactFromEmail: process.env.NUXT_CONTACT_FROM_EMAIL || 'Innovate Ohafia <info@innovateohafia.com>',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://innovateohafia.com',
      flutterwavePublicKey: process.env.NUXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY || ''
    }
  },
  // Nitro configuration for sitemap
  nitro: {
    prerender: {
      routes: ['/sitemap.xml']
    }
  },
  app: {
    head: {
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1',
      title: 'Innovate Ohafia - Igniting Innovation and Empowering Futures',
      meta: [
        { name: 'description', content: 'Igniting youths with a passion for technology and fostering economic development in Ohafia. Join us in transforming our community through innovation.' },
        { name: 'keywords', content: 'Innovate Ohafia, Ohafia tech, Tech community Ohafia, Youth empowerment Nigeria, Ohafia tech conference, Tech entrepreneurship Nigeria, Youth tech skills Nigeria, Ohafia innovation hub, Digital divide Nigeria, Tech career fair Ohafia, Business pitch contest, Tech mentorship program, How to start a tech business in Ohafia, Tech job opportunities in Ohafia, Entrepreneurship track for tech founders, Networking events for tech professionals Ohafia, Nkporo Unity and Technology Centre, Abia State tech initiatives, Digital training academy, Coding and robotics training, Ohafia, Nigeria, technology, innovation, economic growth, ', },
        { name: 'author', content: 'Innovate Ohafia' },
        { name: 'robots', content: 'index, follow' },
        // Open Graph
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: 'Innovate Ohafia - Igniting Youth Passion for Technology' },
        { property: 'og:description', content: 'Igniting youths with a passion for technology and fostering economic development in Ohafia.' },
        { property: 'og:image', content: 'https://innovateohafia.com/og-image.png' },
        { property: 'og:image:secure_url', content: 'https://innovateohafia.com/og-image.png' },
        { property: 'og:url', content: 'https://innovateohafia.com' },
        { property: 'og:site_name', content: 'Innovate Ohafia' },
        { property: 'og:image:width', content: '1080' },
        { property: 'og:image:height', content: '1080' },
        { property: 'og:image:type', content: 'image/png' },
        { property: 'og:image:alt', content: 'Innovate Ohafia - Igniting Innovation and Empowering Futures' },
        // Twitter Card
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Innovate Ohafia - Igniting Youth Passion for Technology' },
        { name: 'twitter:description', content: 'Igniting youths with a passion for technology and fostering economic development in Ohafia.' },
        { name: 'twitter:image', content: 'https://innovateohafia.com/og-image.png' },
        { name: 'twitter:site', content: '@innovateohafia' },
        { name: 'twitter:creator', content: '@innovateohafia' }
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
        { rel: 'canonical', href: 'https://innovateohafia.com' }
      ],
      script: [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            "name": "Innovate Ohafia",
          "url": "https://innovateohafia.com",
          "logo": "https://innovateohafia.com/innovate_ohafia_logo_colored.svg",
            "description": "Igniting youths with a passion for technology and fostering economic development in Ohafia.",
            "address": {
              "@type": "PostalAddress",
              "addressLocality": "Ohafia",
              "addressCountry": "Nigeria"
            },
            "contactPoint": {
              "@type": "ContactPoint",
              "telephone": "+234-706-514-9973",
              "contactType": "Customer service",
              "email": "hi@lenastride.com"
            }
          })
        }
      ]
    }
  },
})
