import { useState, useEffect, useMemo } from 'react';
import { Loader2, Building, ShieldCheck } from 'lucide-react';
import { getVipEstablishments, getVipServices } from '../api/vip';
import { VipSectionHeader } from './VipSectionHeader';
import VipCard from './VipCard';
import { shuffleArray } from '../utils/shuffle';

const MOBILE_VERTICAL_CAP = 6;

export default function VipListingView({ defaultLocation: selectedLocation }) {
  const [establishments, setEstablishments] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('venues'); // 'venues' | 'services'

  useEffect(() => {
    async function loadVipData() {
      try {
        setLoading(true);
        const [venuesRes, servicesRes] = await Promise.allSettled([
          getVipEstablishments(),
          getVipServices()
        ]);

        if (venuesRes.status === 'fulfilled') {
          setEstablishments(venuesRes.value.data?.establishments || venuesRes.value.data || []);
        }
        if (servicesRes.status === 'fulfilled') {
          setServices(servicesRes.value.data?.services || servicesRes.value.data || []);
        }
      } catch (error) {
        console.error('Failed to load VIP data', error);
      } finally {
        setLoading(false);
      }
    }
    loadVipData();
  }, []);

  const filterByLocation = (items, targetCity) => {
    const availableItems = items.filter((item) => item && item.isAvailable !== false);
    if (!targetCity) return shuffleArray(availableItems);
    const target = targetCity.toLowerCase();
    return shuffleArray(
      availableItems.filter((item) => {
        const state = (item.address?.state || '').toLowerCase();
        const city = (item.address?.city || '').toLowerCase();
        return state.includes(target) || city.includes(target);
      })
    );
  };

  const filteredEstablishments = useMemo(
    () => filterByLocation(establishments, selectedLocation),
    [establishments, selectedLocation]
  );
  const filteredServices = useMemo(
    () => filterByLocation(services, selectedLocation),
    [services, selectedLocation]
  );

  const activeList = activeTab === 'venues' ? filteredEstablishments : filteredServices;
  const mobileVerticalList = activeList.slice(0, MOBILE_VERTICAL_CAP);
  const mobileHorizontalList = activeList.slice(MOBILE_VERTICAL_CAP);

  return (
    <div className="w-full animate-in fade-in duration-500">
      <VipSectionHeader />

      {/* Premium Segmented Control Tabs */}
      <div className="flex justify-center mb-8 sm:mb-10">
        <div className="bg-gray-100 p-1 sm:p-1.5 rounded-2xl inline-flex space-x-1 shadow-inner border border-gray-200 max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('venues')}
            className={`flex items-center space-x-1.5 sm:space-x-2 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-black tracking-wider sm:tracking-widest uppercase transition-all duration-300 ${
              activeTab === 'venues'
                ? 'bg-black text-amber-400 shadow-md'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Building className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>VIP Reservation</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('services')}
            className={`flex items-center space-x-1.5 sm:space-x-2 px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-black tracking-wider sm:tracking-widest uppercase transition-all duration-300 ${
              activeTab === 'services'
                ? 'bg-black text-amber-400 shadow-md'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>VIP Services</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-10 h-10 animate-spin text-amber-400 mb-4" />
          <p className="font-medium text-sm uppercase tracking-widest">Curating Portfolio...</p>
        </div>
      ) : activeList.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-gray-200 rounded-3xl bg-gray-50">
          <p className="text-gray-500 font-bold">
            No exclusive {activeTab} available in {selectedLocation} yet.
          </p>
        </div>
      ) : (
        <>
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight capitalize">
              {activeTab} in {selectedLocation}
            </h3>
          </div>

          {/* Mobile Layout: Capped at 6 compact cards vertically, remainder in horizontal snap shelf */}
          <div className="sm:hidden">
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-5">
              {mobileVerticalList.map((item) => (
                <VipCard key={item._id} establishment={item} />
              ))}
            </div>

            {mobileHorizontalList.length > 0 && (
              <div className="mt-8 pt-6 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3.5">
                  <h4 className="text-base font-bold text-gray-900 tracking-tight capitalize">
                    More {activeTab} in {selectedLocation}
                  </h4>
                  <span className="text-xs font-semibold text-gray-400">
                    {mobileHorizontalList.length} more
                  </span>
                </div>

                <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {mobileHorizontalList.map((item) => (
                    <div key={item._id} className="w-[172px] shrink-0 snap-start">
                      <VipCard establishment={item} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop & Tablet Grid */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
            {activeList.map((item) => (
              <VipCard key={item._id} establishment={item} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}