import { Head, Html, Main, NextScript } from 'next/document'

// Fonts are self-hosted and declared once in src/styles/fonts.scss,
// so there is no Google Fonts request here.
export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="theme-color" content="#ffffff" />
        <link rel="icon" href="/favicon2.ico" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
