import { MapPin, Clock, ChevronRight, Gem } from 'lucide-react';
import { Link } from 'react-router-dom';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?auto=format&fit=crop&w=800&q=80';

export default function VipCard({ establishment }) {
  const {
    _id,
    title,
    establishmentType,
    category,
    address,
    images,
    openHours,
    services,
    pricePerNight,
    pricePerDay
  } = establishment || {};

  const isService = category === 'VIP_SERVICE';
  const linkUrl = isService ? `/vip/services/${_id}` : `/vip/${_id}`;

  const mainImage = images?.[0] || FALLBACK_IMAGE;
  const formattedType =
    establishmentType?.replace('_', ' ') || (isService ? 'VIP SERVICE' : 'VIP VENUE');

  const displayedPrice = Number(pricePerDay || pricePerNight || 0);
  const priceLabel = isService ? 'Price Per Day' : 'Required Deposit';
  const locationText = [address?.street, address?.city].filter(Boolean).join(', ') || 'Lagos';

  return (
    <Link
      to={linkUrl}
      className="group block relative w-full h-full rounded-2xl sm:rounded-3xl overflow-hidden bg-neutral-950 sm:bg-black border border-white/10 sm:border-transparent shadow-md sm:shadow-xl hover:shadow-2xl transition-all duration-500 cursor-pointer flex flex-col sm:block sm:aspect-square lg:aspect-[4/5]"
    >
      {/* Image Container: Clean 4:3 header on mobile, full-bleed background on desktop */}
      <div className="relative aspect-[4/3] sm:aspect-auto sm:absolute sm:inset-0 w-full overflow-hidden bg-neutral-900">
        <img
          src={mainImage}
          alt={title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="w-full h-full object-cover sm:opacity-80 group-hover:opacity-100 group-hover:scale-105 sm:group-hover:scale-110 transition-all duration-700 ease-in-out"
        />

        {/* Desktop Dark Gradient Overlay */}
        <div className="hidden sm:block absolute inset-0 bg-gradient-to-b from-black/20 via-black/40 to-black/95 transition-opacity duration-500" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-4 sm:left-4 sm:right-4 flex justify-between items-start z-10">
          <div className="bg-black/75 sm:bg-black/60 backdrop-blur-md px-2 py-1 sm:px-3 sm:py-1.5 rounded-md sm:rounded-full text-[8px] sm:text-[9px] font-black text-amber-400 uppercase tracking-wider sm:tracking-widest border border-amber-400/25 flex items-center space-x-1 sm:space-x-1.5 shadow-md">
            <Gem className="hidden sm:block w-3 h-3 shrink-0" />
            <span className="truncate max-w-[110px] sm:max-w-none">{formattedType}</span>
          </div>

          {/* Desktop Days Open Indicator */}
          {!isService && openHours?.daysOpen && (
            <div className="hidden sm:flex flex-col items-end gap-1">
              {openHours.daysOpen.slice(0, 3).map((day) => (
                <span
                  key={day}
                  className="bg-white/10 backdrop-blur-md text-white text-[8px] font-extrabold uppercase tracking-widest px-2 py-1 rounded-sm border border-white/5"
                >
                  {day.substring(0, 3)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Content Block (Below Image — Crisp, Uncompressed, Legible) */}
      <div className="sm:hidden p-3 flex flex-col flex-grow justify-between bg-neutral-950 text-white">
        <div>
          <h3 className="font-bold text-[13px] leading-snug tracking-tight text-white truncate">
            {title}
          </h3>

          <div className="flex items-center text-[11px] text-gray-400 mt-1">
            <MapPin className="w-3 h-3 mr-1 text-amber-400/80 shrink-0" />
            <span className="truncate">{locationText}</span>
          </div>

          {!isService && openHours?.open && (
            <div className="flex items-center text-[10px] text-gray-400 mt-0.5">
              <Clock className="w-3 h-3 mr-1 text-gray-500 shrink-0" />
              <span className="truncate">
                {openHours.open} - {openHours.close}
              </span>
            </div>
          )}
        </div>

        <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[8px] font-extrabold uppercase tracking-wider text-amber-400/90">
              {priceLabel}
            </span>
            <span className="font-extrabold text-[13px] text-white tracking-tight block truncate">
              ₦{displayedPrice.toLocaleString()}
            </span>
          </div>

          <div className="w-6 h-6 rounded-full bg-amber-400 text-gray-950 flex items-center justify-center shrink-0">
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Desktop Content Overlay (Original Luxury Full-Bleed Layout) */}
      <div className="hidden sm:flex absolute bottom-0 left-0 right-0 p-5 md:p-6 z-10 flex-col justify-end">
        <div className="mb-4">
          <h3 className="font-extrabold text-2xl md:text-3xl tracking-tight text-white drop-shadow-md mb-2">
            {title}
          </h3>
          <div className="flex flex-col space-y-1.5 text-xs font-medium text-gray-300">
            <span className="flex items-center">
              <MapPin className="w-3.5 h-3.5 mr-1.5 text-gray-400 shrink-0" />
              {address?.street && `${address.street}, `}
              {address?.city}
            </span>
            {!isService && openHours?.open && (
              <span className="flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1.5 text-gray-400 shrink-0" />
                {openHours.open} - {openHours.close}
              </span>
            )}
          </div>
        </div>

        {services && services.length > 0 && (
          <div className="flex overflow-x-auto space-x-2 mb-6 pb-2 snap-x [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] border-b border-white/10">
            {services.map((service, idx) => (
              <div
                key={idx}
                className="snap-start shrink-0 bg-white/5 border border-white/10 text-gray-200 px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wide whitespace-nowrap"
              >
                {service}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between bg-white/10 backdrop-blur-lg border border-white/20 p-4 rounded-2xl">
          <div>
            <span className="block text-[9px] font-black uppercase tracking-widest text-amber-400/80 mb-0.5">
              {priceLabel}
            </span>
            <div className="flex items-baseline space-x-1">
              <span className="font-extrabold text-white text-lg md:text-xl tracking-tight">
                ₦{displayedPrice.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="w-10 h-10 rounded-full bg-amber-400 text-gray-900 flex items-center justify-center group-hover:bg-white transition-colors duration-300 shadow-[0_0_20px_rgba(251,191,36,0.3)]">
            <ChevronRight className="w-5 h-5 font-bold" />
          </div>
        </div>
      </div>
    </Link>
  );
}