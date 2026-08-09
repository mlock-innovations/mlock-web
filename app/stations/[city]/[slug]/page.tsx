import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { StationResponse, StationDetail } from '@/lib/types';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/landing/Footer';

const CITY_NAMES: Record<string, string> = {
  indore: 'Indore', mumbai: 'Mumbai', delhi: 'Delhi',
  bangalore: 'Bangalore', chennai: 'Chennai', pune: 'Pune', hyderabad: 'Hyderabad',
};

const AMENITY_LABELS: Record<string, { label: string; icon: string }> = {
  cctv: { label: 'CCTV surveillance', icon: '📹' },
  covered: { label: 'Covered area', icon: '🏠' },
  accessible: { label: 'Accessible', icon: '♿' },
  '24_hours': { label: 'Open 24 hours', icon: '🕐' },
};
const AMENITY_ORDER = ['cctv', 'covered', 'accessible', '24_hours'];

async function getStation(slug: string): Promise<StationDetail | null> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    const res = await fetch(`${apiUrl}/api/v1/stations/${slug}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const json: StationResponse = await res.json();
    return json.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ city: string; slug: string }> }): Promise<Metadata> {
  const { city, slug } = await params;
  const station = await getStation(slug);
  const cityName = CITY_NAMES[city] || city;
  if (!station) return { title: 'Station not found — MLock' };
  return {
    title: `${station.name} Locker Storage — MLock ${cityName}`,
    description: `Secure locker storage at ${station.name}, ${cityName}. Book online, pay via UPI, unlock with your phone. Starting at ₹20/hour. CCTV monitored, insured up to ₹10,000.`,
  };
}

export default async function StationPage({ params }: { params: Promise<{ city: string; slug: string }> }) {
  const { city, slug } = await params;
  const cityName = CITY_NAMES[city] || city;
  const station = await getStation(slug);

  if (!station) notFound();

  const availSizes = station.availability?.sizes ?? [];
  const sizes = [
    { label: 'Small', key: 'small', price: 20, dims: '30×30×45 cm', data: availSizes.find((s) => s.size === 'small') },
    { label: 'Medium', key: 'medium', price: 30, dims: '45×35×55 cm', data: availSizes.find((s) => s.size === 'medium') },
    { label: 'Large', key: 'large', price: 50, dims: '60×45×75 cm', data: availSizes.find((s) => s.size === 'large') },
  ];

  const is24Hours = station.amenities.some((a) => a.code === '24_hours');

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: '52px', minHeight: '100vh', background: '#fff' }}>

        {/* Header */}
        <div style={{ background: 'var(--gray-light)', padding: '48px 0 40px' }}>
          <div style={{ maxWidth: '980px', margin: '0 auto', padding: '0 22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Link href="/" style={{ fontSize: '13px', color: 'var(--gray)', textDecoration: 'none' }}>Home</Link>
              <span style={{ color: 'var(--gray)', fontSize: '13px' }}>›</span>
              <Link href={`/stations/${city}`} style={{ fontSize: '13px', color: 'var(--gray)', textDecoration: 'none' }}>{cityName}</Link>
              <span style={{ color: 'var(--gray)', fontSize: '13px' }}>›</span>
              <span style={{ fontSize: '13px', color: 'var(--black)' }}>{station.name}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '24px', alignItems: 'start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'clamp(24px, 3.5vw, 36px)', color: 'var(--black)', letterSpacing: '-0.3px', lineHeight: 1.1 }}>
                    {station.name}
                  </h1>
                  {is24Hours && (
                    <span style={{ fontSize: '11px', fontWeight: 500, color: '#30a46c', background: 'rgba(48,164,108,0.1)', padding: '3px 10px', borderRadius: '980px', whiteSpace: 'nowrap' }}>Open 24/7</span>
                  )}
                </div>
                <p style={{ fontSize: '15px', color: 'var(--gray)', lineHeight: 1.5 }}>
                  {station.address_line1}
                  {station.address_line2 ? `, ${station.address_line2}` : ''}
                  {station.landmark ? ` · Near ${station.landmark}` : ''}
                </p>
              </div>
              <Link href={`/booking?station=${station.id}`} style={{ display: 'inline-block', background: 'var(--blue)', color: '#fff', fontSize: '14px', fontWeight: 500, padding: '11px 22px', borderRadius: '980px', textDecoration: 'none', whiteSpace: 'nowrap', boxShadow: '0 0 16px rgba(0,113,227,0.25)' }}>
                Book here
              </Link>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: '980px', margin: '0 auto', padding: '48px 22px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '48px', alignItems: 'start' }}>

            {/* Left */}
            <div>
              {/* Availability */}
              <div style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--black)', marginBottom: '16px', letterSpacing: '-0.2px' }}>Locker availability</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {sizes.map((s) => (
                    <div key={s.key} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '16px', alignItems: 'center', padding: '16px 20px', background: 'var(--gray-light)', borderRadius: '12px' }}>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--black)' }}>{s.label}</div>
                        <div style={{ fontSize: '12px', color: 'var(--gray)', marginTop: '2px' }}>{s.dims}</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--black)', fontFamily: 'var(--font-serif)' }}>₹{s.price}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gray)' }}>/hour</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        {s.data ? (
                          <>
                            <div style={{ fontSize: '17px', fontWeight: 600, color: s.data.available > 0 ? '#30a46c' : '#e5484d' }}>{s.data.available}</div>
                            <div style={{ fontSize: '11px', color: 'var(--gray)' }}>of {s.data.total} free</div>
                          </>
                        ) : (
                          <div style={{ fontSize: '13px', color: 'var(--gray)' }}>—</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Amenities */}
              <div style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--black)', marginBottom: '16px', letterSpacing: '-0.2px' }}>Amenities</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                  {AMENITY_ORDER.map((code) => {
                    const meta = AMENITY_LABELS[code];
                    const active = station.amenities.some((a) => a.code === code);
                    return (
                      <div key={code} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', background: active ? 'rgba(0,113,227,0.04)' : 'var(--gray-light)', borderRadius: '10px', border: active ? '1px solid rgba(0,113,227,0.12)' : '1px solid transparent', opacity: active ? 1 : 0.4 }}>
                        <span style={{ fontSize: '16px' }}>{meta?.icon}</span>
                        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--black)' }}>{meta?.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* How to get here */}
              {station.landmark && (
                <div>
                  <h2 style={{ fontSize: '17px', fontWeight: 600, color: 'var(--black)', marginBottom: '12px', letterSpacing: '-0.2px' }}>How to find us</h2>
                  <p style={{ fontSize: '14px', color: 'var(--gray)', lineHeight: 1.7, padding: '16px 20px', background: 'var(--gray-light)', borderRadius: '12px' }}>
                    Located at {station.name}. Look for the MLock kiosk near {station.landmark}. The kiosk has a blue MLock logo and is usually near the main entrance or waiting area.
                  </p>
                </div>
              )}
            </div>

            {/* Right — sticky booking card */}
            <div style={{ position: 'sticky', top: '72px' }}>
              <div style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: '18px', padding: '24px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--black)', marginBottom: '4px' }}>Book a locker here</h3>
                <p style={{ fontSize: '13px', color: 'var(--gray)', marginBottom: '20px', lineHeight: 1.5 }}>Starting at ₹20/hour. Pay via UPI, card, or wallet.</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                  {sizes.map((s) => (
                    <div key={s.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--gray-light)', borderRadius: '8px' }}>
                      <span style={{ fontSize: '13px', color: 'var(--black)', fontWeight: 500 }}>{s.label}</span>
                      <span style={{ fontSize: '13px', color: 'var(--gray)' }}>₹{s.price}/hr</span>
                    </div>
                  ))}
                </div>

                <Link href={`/booking?station=${station.id}`} style={{ display: 'block', textAlign: 'center', background: 'var(--blue)', color: '#fff', fontSize: '14px', fontWeight: 500, padding: '13px', borderRadius: '980px', textDecoration: 'none', marginBottom: '12px' }}>
                  Book now
                </Link>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1l1.3 2.6L10 4l-2 2 .5 3L6 7.7 3.5 9l.5-3-2-2 2.7-.4z" fill="#0071e3"/></svg>
                  <span style={{ fontSize: '12px', color: 'var(--gray)' }}>Items insured up to ₹10,000</span>
                </div>
              </div>

              {station.contact_phone && (
                <div style={{ marginTop: '12px', padding: '14px 16px', background: 'var(--gray-light)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '16px' }}>📞</span>
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--gray)', marginBottom: '2px' }}>Station helpline</div>
                    <a href={`tel:${station.contact_phone}`} style={{ fontSize: '13px', fontWeight: 500, color: 'var(--blue)', textDecoration: 'none' }}>{station.contact_phone}</a>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
