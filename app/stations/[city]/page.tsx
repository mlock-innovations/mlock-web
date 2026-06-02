import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { StationsResponse, Station } from '@/lib/types';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/landing/Footer';

const KNOWN_CITIES = ['indore', 'mumbai', 'delhi', 'bangalore', 'chennai', 'pune', 'hyderabad'];

const CITY_NAMES: Record<string, string> = {
  indore: 'Indore',
  mumbai: 'Mumbai',
  delhi: 'Delhi',
  bangalore: 'Bangalore',
  chennai: 'Chennai',
  pune: 'Pune',
  hyderabad: 'Hyderabad',
};

export async function generateStaticParams() {
  return KNOWN_CITIES.map((city) => ({ city }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city } = await params;
  const cityName = CITY_NAMES[city] || city;
  return {
    title: `Smart Lockers in ${cityName} — MLock`,
    description: `Find secure locker storage at railway stations, malls, and airports in ${cityName}. Book online, unlock with your phone. Starting at ₹20/hour.`,
  };
}

async function getStations(city: string): Promise<Station[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    const res = await fetch(`${apiUrl}/api/v1/stations?city=${city}&status=active`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json: StationsResponse = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;

  if (!KNOWN_CITIES.includes(city)) notFound();

  const cityName = CITY_NAMES[city] || city;
  const stations = await getStations(city);

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: '52px', minHeight: '100vh', background: '#fff' }}>

        {/* Header */}
        <div style={{ background: 'var(--gray-light)', padding: '56px 0 48px' }}>
          <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Link href="/" style={{ fontSize: '13px', color: 'var(--gray)', textDecoration: 'none' }}>Home</Link>
              <span style={{ color: 'var(--gray)', fontSize: '13px' }}>›</span>
              <span style={{ fontSize: '13px', color: 'var(--black)' }}>Stations</span>
              <span style={{ color: 'var(--gray)', fontSize: '13px' }}>›</span>
              <span style={{ fontSize: '13px', color: 'var(--black)' }}>{cityName}</span>
            </div>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(28px, 4vw, 44px)', color: 'var(--black)', letterSpacing: '-0.3px', lineHeight: 1.1, marginBottom: '12px' }}>
              MLock stations in {cityName}
            </h1>
            <p style={{ fontSize: '16px', color: 'var(--gray)', lineHeight: 1.6 }}>
              {stations.length > 0
                ? `${stations.length} station${stations.length > 1 ? 's' : ''} available · Book online, unlock with your phone`
                : 'Coming soon to this city — check back soon'}
            </p>
          </div>
        </div>

        {/* Station list */}
        <div style={{ maxWidth: '980px', margin: '0 auto', padding: '48px 22px' }}>
          {stations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔒</div>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', color: 'var(--black)', marginBottom: '8px' }}>Coming soon to {cityName}</h2>
              <p style={{ fontSize: '15px', color: 'var(--gray)', marginBottom: '24px' }}>We are expanding rapidly. {cityName} stations are on the roadmap.</p>
              <Link href="/" style={{ display: 'inline-block', background: 'var(--blue)', color: '#fff', fontSize: '14px', fontWeight: 500, padding: '10px 22px', borderRadius: '980px', textDecoration: 'none' }}>
                Back to home
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {stations.map((station) => (
                <StationCard key={station.id} station={station} city={city} />
              ))}
            </div>
          )}
        </div>

      </main>
      <Footer />
    </>
  );
}

function StationCard({ station, city }: { station: Station; city: string }) {
  const totalAvailable = station.availability
    ? (station.availability.small?.available || 0) +
      (station.availability.medium?.available || 0) +
      (station.availability.large?.available || 0)
    : null;

  const slug = station.slug || station.id;

  return (
    <Link
      href={`/stations/${city}/${slug}`}
      style={{ textDecoration: 'none', display: 'block' }}
    >
      <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '16px', padding: '24px 28px', display: 'grid', gridTemplateColumns: '1fr auto', gap: '16px', alignItems: 'center', transition: 'box-shadow 0.2s, border-color 0.2s', cursor: 'pointer' }}
        onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = '0 4px 24px rgba(0,0,0,0.08)'; el.style.borderColor = 'rgba(0,113,227,0.3)'; }}
        onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = 'none'; el.style.borderColor = 'rgba(0,0,0,0.08)'; }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--black)', letterSpacing: '-0.2px' }}>{station.name}</h2>
            {station.amenities?.open_24h && (
              <span style={{ fontSize: '10px', fontWeight: 500, color: '#30a46c', background: 'rgba(48,164,108,0.1)', padding: '2px 8px', borderRadius: '980px' }}>24/7</span>
            )}
          </div>
          <p style={{ fontSize: '13px', color: 'var(--gray)', marginBottom: '12px' }}>
            {station.address_line1}{station.landmark ? ` · Near ${station.landmark}` : ''}
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {station.amenities?.cctv && <Tag>CCTV</Tag>}
            {station.amenities?.covered && <Tag>Covered</Tag>}
            {station.amenities?.accessible && <Tag>Accessible</Tag>}
            {station.is_indoor && <Tag>Indoor</Tag>}
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          {totalAvailable !== null ? (
            <>
              <div style={{ fontSize: '28px', fontWeight: 600, color: totalAvailable > 0 ? '#30a46c' : '#e5484d', letterSpacing: '-0.5px', fontFamily: 'var(--font-serif)' }}>
                {totalAvailable}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '2px' }}>
                {totalAvailable > 0 ? 'lockers free' : 'all occupied'}
              </div>
            </>
          ) : (
            <div style={{ fontSize: '13px', color: 'var(--gray)' }}>Check availability</div>
          )}
          <div style={{ marginTop: '12px', fontSize: '13px', fontWeight: 500, color: 'var(--blue)' }}>
            View details →
          </div>
        </div>
      </div>
    </Link>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ fontSize: '11px', color: 'var(--gray)', background: 'var(--gray-light)', padding: '3px 8px', borderRadius: '980px', fontWeight: 500 }}>
      {children}
    </span>
  );
}
