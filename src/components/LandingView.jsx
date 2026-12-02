import { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowRight, Loader2, Search, Play, X } from 'lucide-react';
import FeaturedExperiencesCarousel from './FeaturedExperiencesCarousel';
import PropertyCard from './PropertyCard';
import { PremiumHotelCard } from './HotelCard';
import CarCard from './CarCard';
import VipCard from './VipCard';
import { getProperties } from '../api/properties';
import { getHotels } from '../api/hotel';
import { getCars } from '../api/car';
import { getVipEstablishments, getVipServices } from '../api/vip';
import { parseBookedRanges, rangeOverlapsBooking } from '../utils/availability';
import { shuffleArray } from '../utils/shuffle';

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

const matchesCityState = (item, targetCity, defaultToLagosWhenMissing = false) => {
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

const mapPropertyProps = (item, activeCityContext) => ({
  id: item._id,
  title: item.title,
  location:
    item.address?.street && item.address?.city
      ? `${item.address.street}, ${item.address.city}`
      : item.address?.city && item.address?.state
        ? `${item.address.city}, ${item.address.state}`
        : `${activeCityContext}, Nigeria`,
  price: Number(item.pricePerNight || item.price || 0),
  rating: item.rating || 0,
  numReviews: item.numReviews || 0,
  dates: 'Available Now',
  isRentalVerified: item.isVerified ?? true,
  isAvailable: item.isAvailable,
  images: item.images,
  image:
    item.images && item.images.length > 0
      ? item.images[0]
      : 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80'
});

const NEIGHBORHOOD_SUBTITLES = {
  lekki: 'Waterfront apartments, private cinemas & gated estates',
  'lekki phase 1': 'Nightlife-adjacent duplexes & designer penthouses',
  ikoyi: 'Ultra-private residences in the heart of old money Lagos',
  'victoria island': 'Executive stays minutes from business & fine dining',
  'banana island': 'Exclusive waterfront living with 24/7 concierge',
  ikeja: 'Serene GRA retreats close to Murtala Muhammed Airport',
  maitama: 'Diplomatic-grade luxury residences & tranquil suites',
  asokoro: 'Hilltop privacy & executive apartments in Abuja',
  'wuse 2': 'Central Abuja stays steps from lounges & dining'
};

export default function LandingView({
  activeCityContext = 'Lagos',
  searchFilters = {},
  onCategoryChange
}) {
  const [data, setData] = useState({
    shortlets: [],
    hotels: [],
    cars: [],
    vipVenues: [],
    vipServices: []
  });
  const [loading, setLoading] = useState(true);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function loadLandingInventory() {
      setLoading(true);
      const [shortletsRes, hotelsRes, carsRes, venuesRes, servicesRes] = await Promise.allSettled([
        getProperties({ category: 'SHORTLET' }),
        getHotels(),
        getCars(),
        getVipEstablishments(),
        getVipServices()
      ]);

      if (!isMounted) return;

      setData({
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

    loadLandingInventory();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (isVideoPlaying && videoRef.current) {
      videoRef.current.play().catch(() => {
        // Fallback if browser blocks unmuted autoplay; native controls remain active
      });
    }
  }, [isVideoPlaying]);

  // Shuffle city pools once per data load or city switch so every visit surfaces a fresh mix
  const shuffledCityPools = useMemo(() => {
    const targetCity = activeCityContext.toLowerCase().trim();

    return {
      shortlets: shuffleArray(
        data.shortlets.filter(
          (s) => s && s.isAvailable !== false && matchesCityState(s, targetCity, false)
        )
      ),
      hotels: shuffleArray(
        data.hotels.filter(
          (h) => h && h.isAvailable !== false && matchesCityState(h, targetCity, false)
        )
      ),
      cars: shuffleArray(
        data.cars.filter(
          (c) => c && c.isAvailable !== false && matchesCityState(c, targetCity, true)
        )
      ),
      vips: shuffleArray(
        [...data.vipVenues, ...data.vipServices].filter(
          (v) => v && v.isAvailable !== false && matchesCityState(v, targetCity, false)
        )
      )
    };
  }, [data, activeCityContext]);

  const searchStr = (searchFilters.location || '').toLowerCase().trim();
  const hasActiveSearch = Boolean(
    searchStr ||
    searchFilters.checkIn ||
    searchFilters.checkOut ||
    Number(searchFilters.adults) > 0 ||
    Number(searchFilters.children) > 0
  );

  // Apply search/date/guest filters on top of the shuffled pools
  const cityInventory = useMemo(() => {
    const requestedGuests = (Number(searchFilters.adults) || 0) + (Number(searchFilters.children) || 0);
    const reqStart = searchFilters.checkIn ? new Date(searchFilters.checkIn) : null;
    const reqEnd = searchFilters.checkOut ? new Date(searchFilters.checkOut) : null;

    const matchesSearch = (item) => {
      if (!searchStr) return true;
      const city = (item.address?.city || item.location?.city || '').toLowerCase();
      const state = (item.address?.state || item.location?.state || '').toLowerCase();
      const street = (item.address?.street || item.location?.street || '').toLowerCase();
      const title = (item.title || item.make || item.carModel || '').toLowerCase();
      return (
        city.includes(searchStr) ||
        searchStr.includes(city) ||
        state.includes(searchStr) ||
        street.includes(searchStr) ||
        title.includes(searchStr)
      );
    };

    const matchesDates = (item) => {
      if (!reqStart || !reqEnd) return true;
      const bookedRanges = parseBookedRanges(item);
      if (bookedRanges.length === 0) return true;
      return !rangeOverlapsBooking(reqStart, reqEnd, bookedRanges);
    };

    const shortlets = shuffledCityPools.shortlets.filter(
      (s) =>
        (requestedGuests === 0 || (s.maxGuests || s.capacity?.guests || 1) >= requestedGuests) &&
        matchesDates(s) &&
        matchesSearch(s)
    );

    const hotels = shuffledCityPools.hotels.filter(
      (h) => matchesDates(h) && matchesSearch(h)
    );

    const cars = shuffledCityPools.cars.filter(
      (c) => matchesDates(c) && matchesSearch(c)
    );

    const vips = shuffledCityPools.vips.filter((v) => matchesSearch(v));

    return { shortlets, hotels, cars, vips };
  }, [shuffledCityPools, searchFilters, searchStr]);

  // Group already-shuffled shortlets by `address.city` ("Places in Lekki", "Places in Ikoyi", etc.)
  const neighborhoodGroups = useMemo(() => {
    const groupsMap = new Map();

    cityInventory.shortlets.forEach((prop) => {
      const rawDistrict = (prop.address?.city || '').trim();
      if (!rawDistrict) return;
      if (rawDistrict.toLowerCase() === activeCityContext.toLowerCase()) return;

      const key = rawDistrict.toLowerCase();
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          name: rawDistrict,
          items: []
        });
      }
      groupsMap.get(key).items.push(prop);
    });

    return shuffleArray(Array.from(groupsMap.values())).slice(0, 4);
  }, [cityInventory.shortlets, activeCityContext]);

  const totalMatches =
    cityInventory.shortlets.length +
    cityInventory.hotels.length +
    cityInventory.cars.length +
    cityInventory.vips.length;

  return (
    <div className="w-full pb-16 md:pb-8 animate-in fade-in duration-500">
      {/* Editorial Hero Headline */}
      <header className="mb-6 sm:mb-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-gray-900 leading-[1.15]">
              Explore premium hospitality across{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary via-rose-500 to-amber-500">
                Lagos and Abuja
              </span>
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-gray-500 mt-2 leading-relaxed">
              Verified shortlets, boutique hotels, executive rides, and private VIP access tailored to your itinerary.
            </p>
          </div>

          {onCategoryChange && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0">
              {[
                { id: 'shortlet', label: 'Shortlets' },
                { id: 'hotel', label: 'Hotels' },
                { id: 'car', label: 'Car Rentals' },
                { id: 'vip', label: 'VIP Access' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id)}
                  className="px-3.5 py-1.5 rounded-full border border-gray-200 bg-white hover:border-gray-900 text-xs font-bold text-gray-800 whitespace-nowrap transition-colors"
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Top Cross-Vertical Showcase Carousel */}
      {!hasActiveSearch && (
        <FeaturedExperiencesCarousel activeCityContext={activeCityContext} />
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-10 h-10 animate-spin text-brand-primary mb-3" />
          <p className="text-sm font-medium">Curating stays &amp; experiences in {activeCityContext}...</p>
        </div>
      ) : totalMatches === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-gray-50 p-6 rounded-full mb-4">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">No exact matches found</h3>
          <p className="text-gray-500 text-sm mt-2 max-w-sm mx-auto">
            Try clearing your search filters or switching cities to explore available stays and rides.
          </p>
        </div>
      ) : (
        <div className="space-y-12 sm:space-y-14">
          {/* 1. Dynamic Neighborhood Rows ("Places in Lekki", "Places in Ikoyi", etc.) */}
          {neighborhoodGroups.map((group) => {
            const subtitle =
              NEIGHBORHOOD_SUBTITLES[group.name.toLowerCase()] ||
              `Handpicked shortlets and private apartments in ${group.name}`;
            const visibleCards = group.items.slice(0, 8);

            return (
              <section key={group.name}>
                <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
                  <div>
                    <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                      Places in{' '}
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-rose-500">
                        {group.name}
                      </span>
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{subtitle}</p>
                  </div>

                  {onCategoryChange && (
                    <button
                      type="button"
                      onClick={() => onCategoryChange('shortlet')}
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-gray-900 hover:text-brand-primary transition-colors shrink-0"
                    >
                      <span>See all</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Mobile Horizontal Shelf */}
                <div className="sm:hidden flex gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {visibleCards.map((item) => (
                    <div key={item._id} className="w-[172px] shrink-0 snap-start">
                      <PropertyCard property={mapPropertyProps(item, activeCityContext)} />
                    </div>
                  ))}
                </div>

                {/* Desktop 4-Column Grid */}
                <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 gap-y-8">
                  {visibleCards.slice(0, 4).map((item) => (
                    <PropertyCard
                      key={item._id}
                      property={mapPropertyProps(item, activeCityContext)}
                    />
                  ))}
                </div>
              </section>
            );
          })}

          {/* Fallback Shortlets Row if listings lacked granular `address.city` */}
          {neighborhoodGroups.length === 0 && cityInventory.shortlets.length > 0 && (
            <section>
              <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
                <div>
                  <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                    Signature Stays in{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-rose-500">
                      {activeCityContext}
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Verified apartments &amp; luxury residences ready for instant booking
                  </p>
                </div>

                {onCategoryChange && (
                  <button
                    type="button"
                    onClick={() => onCategoryChange('shortlet')}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-gray-900 hover:text-brand-primary transition-colors shrink-0"
                  >
                    <span>Explore shortlets</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
                {cityInventory.shortlets.slice(0, 4).map((item) => (
                  <PropertyCard
                    key={item._id}
                    property={mapPropertyProps(item, activeCityContext)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Editorial Brand Film Showcase ("Who We Are") */}
          {!hasActiveSearch && (
            <section
              aria-label="Who We Are"
              className="relative rounded-[2rem] bg-neutral-950 border border-neutral-800/90 overflow-hidden px-5 py-8 sm:px-10 sm:py-12 md:px-14 shadow-[0_24px_60px_rgba(0,0,0,0.16)]"
            >
              {/* Subtle Architectural Hairline Accent */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent pointer-events-none" />

              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12">
                {/* Left Column: Editorial Copy */}
                <div className="w-full md:max-w-lg text-center md:text-left">
                  <div className="inline-flex items-center space-x-2.5 mb-3">
                    <span className="w-1.5 h-3.5 rounded-full bg-brand-primary" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-neutral-400">
                      Rentals Africa
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
                    Who We Are
                  </h2>

                  <p className="text-xs sm:text-sm md:text-base text-neutral-300 mt-3 leading-relaxed">
                    A single standard of luxury across Nigeria’s premier cities—combining inspected shortlet residences, boutique hotels, chauffeured vehicles, and discreet VIP concierge under one roof.
                  </p>

                  {/* Minimal Editorial Metrics */}
                  <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-neutral-800/90 text-left">
                    <div>
                      <p className="text-sm sm:text-lg font-extrabold text-white">100%</p>
                      <p className="text-[10px] sm:text-xs text-neutral-400 mt-0.5">
                        Inspected Stays
                      </p>
                    </div>
                    <div>
                      <p className="text-sm sm:text-lg font-extrabold text-white">Lagos &amp; Abuja</p>
                      <p className="text-[10px] sm:text-xs text-neutral-400 mt-0.5">
                        Prime Districts
                      </p>
                    </div>
                    <div>
                      <p className="text-sm sm:text-lg font-extrabold text-amber-400">24/7</p>
                      <p className="text-[10px] sm:text-xs text-neutral-400 mt-0.5">
                        Guest Concierge
                      </p>
                    </div>
                  </div>

                  {!isVideoPlaying && (
                    <div className="mt-6 flex justify-center md:justify-start">
                      <button
                        type="button"
                        onClick={() => setIsVideoPlaying(true)}
                        className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-white text-neutral-950 hover:bg-neutral-100 text-xs font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] shadow-lg"
                      >
                        <Play className="w-3.5 h-3.5 fill-neutral-950" />
                        <span>Play Brand Film</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Right Column: Bespoke Portrait Phone-Screen Frame (9:18 / 2:4 ratio) */}
                <div className="shrink-0 flex flex-col items-center">
                  <div className="relative w-[228px] sm:w-[252px] lg:w-[272px] aspect-[9/18] rounded-[2.6rem] p-[7px] bg-gradient-to-b from-neutral-600 via-neutral-800 to-neutral-900 shadow-[0_25px_55px_rgba(0,0,0,0.65)] ring-1 ring-white/15">
                    {/* Inner Screen Bezel */}
                    <div className="relative w-full h-full rounded-[2.2rem] overflow-hidden bg-black">
                      {/* Top Hardware Speaker Pill */}
                      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-16 h-1.5 rounded-full bg-neutral-900/90 border border-white/10 pointer-events-none" />

                      {isVideoPlaying ? (
                        <>
                          <video
                            ref={videoRef}
                            src="/Rentals.mp4"
                            controls
                            autoPlay
                            playsInline
                            preload="auto"
                            onEnded={() => setIsVideoPlaying(false)}
                            className="w-full h-full object-cover bg-black"
                          />
                          <button
                            type="button"
                            onClick={() => setIsVideoPlaying(false)}
                            aria-label="Close video"
                            className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-black/75 hover:bg-black text-white border border-white/20 backdrop-blur-md flex items-center justify-center transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsVideoPlaying(true)}
                          aria-label="Play Who We Are video"
                          className="group relative w-full h-full flex flex-col items-center justify-between p-6 text-center focus:outline-none"
                        >
                          {/* Architectural Cover Background */}
                          <img
                            src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80"
                            alt="Who We Are - Rentals Africa"
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/60" />

                          {/* Top Screen Tag */}
                          <div className="relative z-10 mt-5">
                            <span className="inline-block px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[9px] font-bold uppercase tracking-[0.2em] text-amber-300">
                              Our Story
                            </span>
                          </div>

                          {/* Center Interactive Play Icon */}
                          <div className="relative z-10 flex flex-col items-center">
                            <div className="w-16 h-16 rounded-full bg-white/95 group-hover:bg-brand-primary text-neutral-950 group-hover:text-white flex items-center justify-center shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-300 group-hover:scale-110">
                              <Play className="w-6 h-6 fill-current ml-0.5" />
                            </div>
                            <span className="mt-3 text-sm font-extrabold tracking-tight text-white">
                              Who We Are
                            </span>
                            <span className="text-[11px] text-neutral-300 mt-0.5">
                              Tap to watch
                            </span>
                          </div>

                          {/* Bottom Screen Caption */}
                          <div className="relative z-10 w-full pt-3 border-t border-white/10">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                              Rentals Africa
                            </p>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2. Boutique & Luxury Hotels Section */}
          {cityInventory.hotels.length > 0 && (
            <section className="pt-8 border-t border-gray-100">
              <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
                <div>
                  <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                    Boutique &amp; Luxury{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-orange-600">
                      Hotels in {activeCityContext}
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Full-service suites, rooftop lounges &amp; morning breakfast included
                  </p>
                </div>

                {onCategoryChange && (
                  <button
                    type="button"
                    onClick={() => onCategoryChange('hotel')}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-gray-900 hover:text-brand-primary transition-colors shrink-0"
                  >
                    <span>All hotels</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
                {cityInventory.hotels.slice(0, 4).map((hotel) => (
                  <PremiumHotelCard key={hotel._id} hotel={hotel} />
                ))}
              </div>
            </section>
          )}

          {/* 3. Chauffeur & Executive Car Rentals Section */}
          {cityInventory.cars.length > 0 && (
            <section className="pt-8 border-t border-gray-100">
              <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
                <div>
                  <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                    Executive{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-blue-600">
                      Fleet &amp; Chauffeurs
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Airport pickups, business convoys &amp; weekend SUVs in {activeCityContext}
                  </p>
                </div>

                {onCategoryChange && (
                  <button
                    type="button"
                    onClick={() => onCategoryChange('car')}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-gray-900 hover:text-brand-primary transition-colors shrink-0"
                  >
                    <span>View fleet</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
                {cityInventory.cars.slice(0, 4).map((car) => (
                  <CarCard key={car._id} car={car} />
                ))}
              </div>
            </section>
          )}

          {/* 4. VIP Access & Concierge Section */}
          {cityInventory.vips.length > 0 && (
            <section className="pt-8 border-t border-gray-100">
              <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
                <div>
                  <h2 className="text-lg sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                    After-Hours &amp;{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-yellow-600 to-gray-900">
                      VIP Concierge
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    Private table reservations, yacht charters &amp; close protection in {activeCityContext}
                  </p>
                </div>

                {onCategoryChange && (
                  <button
                    type="button"
                    onClick={() => onCategoryChange('vip')}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-gray-900 hover:text-brand-primary transition-colors shrink-0"
                  >
                    <span>Explore VIP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
                {cityInventory.vips.slice(0, 4).map((vip) => (
                  <VipCard key={vip._id} establishment={vip} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
