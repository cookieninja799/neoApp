import React from 'react';
import Layout from './layout';
import Dashboard from '@/components/Dashboard/Dash';
import MyGlobe from '../components/OrbitalPath/OrbitalVisualization';
import { getTodayNeoDay } from '@/lib/neo/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const result = await getTodayNeoDay();

  return (
    <Layout>
      <main className="flex flex-col items-center justify-center">
        <Dashboard result={result} />
        <MyGlobe />
        <footer />
      </main>
    </Layout>
  );
}
