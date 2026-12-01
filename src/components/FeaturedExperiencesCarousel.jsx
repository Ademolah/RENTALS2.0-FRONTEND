import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getProperties } from '../api/properties';
import { getHotels } from '../api/hotel';
import { getCars } from '../api/car';
import { getVipEstablishments, getVipServices } from '../api/vip';
import { shuffleArray } from '../utils/shuffle';

const MAX_SHOWCASE_ITEMS = 10;

const FALLBACK_IMAGES = {
  SHORTLET: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
  HOTEL: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  CAR: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
  VIP_VENUE: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=800&q=80',
  VIP_SERVICE: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80'
};

const extractList = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  }
  if (Array.isArray(payload.data)) return payload.data;
  return [];
};

const matchesCity = (item, targetCity, defaultToLagosWhenMissing = false) => {
  const city = (item?.address?.city || item?.location?.city || '').toLowerCase();
  const state = (item?.address?.state || item?.location?.state || '').toLowerCase();
  const street = (item?.address?.street || item?.location?.street || '').toLowerCase();

  if (!city && !state && !street) {
    return defaultToLagosWhenMissing ? targetCity === 'lagos' : false;
  }

  return (
    (city && (city.includes(targetCity) || targetCity.includes(city))) ||
    (state && (state.includes(targetCity) || targetCity.includes(state))) ||
    street.includes(targetCity)
  );
};

const formatLocation = (item, fallbackCity) => {
  const city = item?.address?.city || item?.location?.city;
  const state = item?.address?.state || item?.location?.state;
  if (city && state) return `${city}, ${state}`;
  return city || state || `${fallbackCity}, Nigeria`;
};

export default function FeaturedExperiencesCarousel({ activeCityContext = 'Lagos' }) {
  const [rawData, setRawData] = useState({
    shortlets: [],
    hotels: [],
    cars: [],
    vipVenues: [],
    vipServices: []
  });
  const [loading, setLoading] = useState(true);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [hasScrolled, setHasScrolled] = useState(false);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchCrossVerticalListings() {
      setLoading(true);
      const [shortletsRes, hotelsRes, carsRes, venuesRes, servicesRes] = await Promise.allSettled([
        getProperties({ category: 'SHORTLET' }),
        getHotels(),
        getCars(),
        getVipEstablishments(),
        getVipServices()
      ]);

      if (!isMounted) return;

      setRawData({
        shortlets:
          shortletsRes.status === 'fulfilled'
            ? extractList(shortletsRes.value, ['properties'])
            : [],
        hotels:
          hotelsRes.status === 'fulfilled'
            ? extractList(hotelsRes.value, ['hotels', 'properties'])
            : [],
        cars:
          carsRes.status === 'fulfilled'
            ? extractList(carsRes.value, ['cars', 'vehicles'])
            : [],
        vipVenues:
          venuesRes.status === 'fulfilled'
            ? extractList(venuesRes.value, ['establishments', 'venues'])
            : [],
        vipServices:
          servicesRes.status === 'fulfilled'
            ? extractList(servicesRes.value, ['services'])
            : []
      });
      setLoading(false);
    }

    fetchCrossVerticalListings();
    return () => {
      isMounted = false;
    };
  }, []);

  const mixedItems = useMemo(() => {
    const targetCity = activeCityContext.toLowerCase().trim();

    // Shuffle each category independently before round-robin interleaving
    // so every load rotates different items while preserving cross-category variety
    const shortlets = shuffleArray(
      rawData.shortlets
        .filter((s) => s && s.isAvailable !== false && matchesCity(s, targetCity, false))
        .map((s) => ({
          key: `shortlet-${s._id}`,
          type: 'SHORTLET',
          badge: 'Shortlet',
          route: `/property/${s._id}`,
          title: s.title || 'Luxury Shortlet',
          location: formatLocation(s, activeCityContext),
          image: s.images?.[0] || FALLBACK_IMAGES.SHORTLET,
          price: Number(s.pricePerNight || s.price || 0),
          unit: 'night'
        }))
    );

    const hotels = shuffleArray(
      rawData.hotels
        .filter((h) => h && h.isAvailable !== false && matchesCity(h, targetCity, false))
        .map((h) => ({
          key: `hotel-${h._id}`,
          type: 'HOTEL',
          badge: 'Hotel',
          route: `/hotel/${h._id}`,
          title: h.title || 'Luxury Hotel',
          location: formatLocation(h, activeCityContext),
          image: h.images?.[0] || FALLBACK_IMAGES.HOTEL,
          price: Number(h.startingPrice || h.pricePerNight || 0),
          unit: 'night'
        }))
    );

    const cars = shuffleArray(
      rawData.cars
        .filter((c) => c && c.isAvailable !== false && matchesCity(c, targetCity, true))
        .map((c) => {
          const carName =
            c.title ||
            [c.year, c.make, c.carModel || c.model].filter(Boolean).join(' ') ||
            'Chauffeur Car';
          return {
            key: `car-${c._id}`,
            type: 'CAR',
            badge: 'Car Rental',
            route: `/cars/${c._id}`,
            title: carName,
            location: formatLocation(c, activeCityContext),
            image: c.images?.[0] || FALLBACK_IMAGES.CAR,
            price: Number(c.pricePerDay || c.dailyRate || c.price || 0),
            unit: 'day'
          };
        })
    );

    const vipVenues = shuffleArray(
      rawData.vipVenues
        .filter((v) => v && v.isAvailable !== false && matchesCity(v, targetCity, false))
        .map((v) => ({
          key: `vip-venue-${v._id}`,
          type: 'VIP_VENUE',
          badge: 'VIP Venue',
          route: `/vip/${v._id}`,
          title: v.title || 'VIP Lounge',
          location: formatLocation(v, activeCityContext),
          image: v.images?.[0] || FALLBACK_IMAGES.VIP_VENUE,
          price: Number(v.depositAmount || v.pricePerNight || 0),
          unit: 'deposit'
        }))
    );

    const vipServices = shuffleArray(
      rawData.vipServices
        .filter((s) => s && s.isAvailable !== false && matchesCity(s, targetCity, false))
        .map((s) => ({
          key: `vip-service-${s._id}`,
          type: 'VIP_SERVICE',
          badge: 'VIP Service',
          route: `/vip/services/${s._id}`,
          title: s.title || 'VIP Concierge',
          location: formatLocation(s, activeCityContext),
          image: s.images?.[0] || FALLBACK_IMAGES.VIP_SERVICE,
          price: Number(s.pricePerDay || s.price || 0),
          unit: 'day'
        }))
    );

    const buckets = [shortlets, hotels, cars, vipVenues, vipServices];
    const interleaved = [];
    let pointer = 0;

    while (interleaved.length < MAX_SHOWCASE_ITEMS) {
      let addedInRound = false;
      for (const bucket of buckets) {
        if (pointer < bucket.length && interleaved.length < MAX_SHOWCASE_ITEMS) {
          interleaved.push(bucket[pointer]);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      pointer += 1;
    }

    return interleaved;
  }, [rawData, activeCityContext]);

  const updateScrollButtons = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (el.scrollLeft > 8) {
      setHasScrolled(true);
    }
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    setHasScrolled(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
    }
  }, [activeCityContext]);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [mixedItems]);

  const handleScroll = (direction) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.75, 260);
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth'
    });
  };

  const renderCategoryBadge = (item) => {
    const isVip = item.type === 'VIP_VENUE' || item.type === 'VIP_SERVICE';
    return (
      <span
        className={`inline-block px-2.5 py-1 rounded-md text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest shadow-sm backdrop-blur-md ${
          isVip
            ? 'bg-gray-950/90 text-amber-400 border border-amber-400/30'
            : 'bg-white/95 text-gray-900'
        }`}
      >
        {item.badge}
      </span>
    );
  };

  if (!loading && mixedItems.length === 0) {
    return null;
  }

  return (
    <section className="mb-8 sm:mb-10 pb-7 sm:pb-8 border-b border-gray-100 animate-in fade-in duration-500">
      <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
            Explore {activeCityContext} Experiences
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Shortlets, hotels, luxury cars &amp; VIP access ready to book
          </p>
        </div>

        {!loading && mixedItems.length > 2 && (
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              disabled={!canScrollLeft}
              aria-label="Scroll left"
              className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-700 hover:border-gray-900 hover:text-gray-900 transition-colors disabled:opacity-30 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              disabled={!canScrollRight}
              aria-label="Scroll right"
              className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-700 hover:border-gray-900 hover:text-gray-900 transition-colors disabled:opacity-30 disabled:pointer-events-none"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        {!loading && !hasScrolled && canScrollRight && (
          <button
            type="button"
            onClick={() => handleScroll('right')}
            aria-label="Scroll right for more experiences"
            className="absolute right-1.5 top-[38%] -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 backdrop-blur-md border border-gray-200/80 shadow-lg flex items-center justify-center text-gray-900 animate-pulse hover:scale-105 active:scale-95 transition-transform"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        )}

        <div
          ref={scrollContainerRef}
          onScroll={updateScrollButtons}
          className="flex gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={`skeleton-${idx}`}
                  className="w-[172px] sm:w-[216px] md:w-[236px] shrink-0 snap-start animate-pulse"
                >
                  <div className="aspect-[4/3] rounded-2xl bg-gray-100 mb-2.5" />
                  <div className="h-3.5 bg-gray-100 rounded-md w-4/5 mb-1.5" />
                  <div className="h-3 bg-gray-100 rounded-md w-3/5 mb-1.5" />
                  <div className="h-3.5 bg-gray-100 rounded-md w-1/2" />
                </div>
              ))
            : mixedItems.map((item) => (
                <Link
                  key={item.key}
                  to={item.route}
                  className="group w-[172px] sm:w-[216px] md:w-[236px] shrink-0 snap-start block focus:outline-none"
                >
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 mb-2.5 border border-gray-100">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMAGES[item.type];
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                    <div className="absolute top-2.5 left-2.5">
                      {renderCategoryBadge(item)}
                    </div>
                  </div>

                  <div className="space-y-0.5 px-0.5">
                    <h3 className="text-xs sm:text-sm font-bold text-gray-900 truncate group-hover:text-brand-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-gray-500 truncate">
                      {item.location}
                    </p>
                    <p className="text-xs sm:text-sm text-gray-900 pt-0.5">
                      {item.price > 0 ? (
                        <>
                          <span className="font-extrabold">
                            ₦{item.price.toLocaleString()}
                          </span>{' '}
                          <span className="text-gray-500 font-normal text-[11px] sm:text-xs">
                            {item.unit === 'deposit' ? 'deposit' : `/ ${item.unit}`}
                          </span>
                        </>
                      ) : (
                        <span className="font-semibold text-gray-600 text-xs">
                          View details
                        </span>
                      )}
                    </p>
                  </div>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}