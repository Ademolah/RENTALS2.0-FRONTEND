import { MapPin, Users, Settings2, Gauge } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CarCard({ car }) {
  // Safe fallbacks for data
  const make = car.make || 'Unknown Make';
  const model = car.carModel || 'Model';
  const price = Number(car.pricePer12Hours || car.price || 0);
  const image = car.images?.[0] || 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80';

  return (
    <Link to={`/cars/${car._id}`} className="group flex flex-col gap-2 sm:gap-3 rounded-2xl transition-all duration-300">
      
      {/* Image Hero Container */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gray-100">
        <img 
          src={image} 
          alt={`${make} ${model}`}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        
        {/* R Verified Badge */}
        <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 px-1.5 py-0.5 sm:px-2 sm:py-1 bg-white/95 backdrop-blur-sm shadow-sm rounded-md flex items-center space-x-1">
          <span className="text-brand-primary font-bold text-xs sm:text-sm leading-none">R</span>
          <span className="text-[9px] sm:text-[10px] font-bold text-gray-800 uppercase tracking-wider">Verified</span>
        </div>
      </div>

      {/* Content Details */}
      <div className="flex flex-col px-0.5 sm:px-1">
        
        {/* Title & Year */}
        <h3 className="text-[13px] sm:text-lg font-semibold sm:font-bold text-gray-900 leading-snug truncate">
          {make} {model} <span className="text-gray-500 text-[11px] sm:text-sm font-medium ml-0.5 sm:ml-1">{car.year}</span>
        </h3>
        
        {/* Location */}
        <div className="flex items-center text-gray-500 text-xs sm:text-sm mt-0.5 sm:mt-1">
          <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 flex-shrink-0" />
          <span className="truncate">{car.location?.city || 'Lagos'}, {car.location?.state || 'LA'}</span>
        </div>
        
        {/* Price */}
        <div className="mt-1 sm:mt-2.5 flex items-baseline space-x-1 sm:space-x-1.5">
          <span className="text-[13px] sm:text-lg font-bold sm:font-extrabold text-brand-dark">
            ₦{price.toLocaleString()}
          </span>
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-gray-500 font-bold">
            per day
          </span>
        </div>

        {/* Elegant Divider */}
        <div className="h-[1px] w-full bg-gray-100 my-2 sm:my-3"></div>

        {/* Vehicle Specs Bar */}
        <div className="flex items-center justify-between text-gray-500 text-[10px] sm:text-xs font-medium px-0.5 sm:px-1">
          <div className="flex items-center gap-1 sm:gap-1.5" title="Seats">
            <Users className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
            <span>{car.seatNumber || 4} Seats</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5" title="Transmission">
            <Settings2 className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
            <span className="capitalize">{car.transmission || 'Auto'}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5" title="Category">
            <Gauge className="w-4 h-4 shrink-0" />
            <span className="capitalize">{car.category || 'Standard'}</span>
          </div>
        </div>
      </div>
      
    </Link>
  );
}