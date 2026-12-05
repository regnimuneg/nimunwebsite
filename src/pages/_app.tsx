import MainLayout from '@/components/layout/MainLayout'
import { LenisProvider } from '@/lib/lenis'
import '@/styles/index.scss'
import type { AppProps } from 'next/app'
import Head from 'next/head'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <LenisProvider>
        <MainLayout>
          <Component {...pageProps} />
        </MainLayout>
      </LenisProvider>
    </>
  )
}
