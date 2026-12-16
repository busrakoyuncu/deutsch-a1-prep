import {
  BankIcon, BedIcon, BeerBottleIcon, BicycleIcon, BirdIcon, BookIcon, BowlSteamIcon, BreadIcon, BusIcon, CakeIcon, CarIcon, CatIcon, ChairIcon, ChalkboardTeacherIcon, CheeseIcon, ChefHatIcon, CityIcon, CloudRainIcon, CloudSnowIcon,
  CoffeeIcon, CookingPotIcon, DeskIcon, DogIcon, DressIcon, EarIcon, EggIcon, EnvelopeIcon, FilmSlateIcon, FishIcon, FlowerTulipIcon, GuitarIcon, HandIcon, HandbagIcon, LampIcon, LaptopIcon, MoneyIcon, MountainsIcon, MusicNotesIcon,
  PantsIcon, PersonSimpleSwimIcon, PersonSimpleWalkIcon, PillIcon, PintGlassIcon, PizzaIcon, SneakerIcon, SoccerBallIcon, StethoscopeIcon, SunIcon, TaxiIcon, TeaBagIcon, TelevisionIcon, ToothIcon, TrainIcon, TreeIcon, WashingMachineIcon, WavesIcon,
  type Icon,
} from '@phosphor-icons/react';
import type { Picture as PictureData, PictureIcon } from '@/content/schema';

const icons: Record<PictureIcon, Icon> = {
  bag: HandbagIcon, bank: MoneyIcon, bed: BedIcon, bike: BicycleIcon, bird: BirdIcon, book: BookIcon, bread: BreadIcon, bus: BusIcon, cake: CakeIcon, car: CarIcon, cat: CatIcon, chair: ChairIcon, cheese: CheeseIcon, cinema: FilmSlateIcon,
  city: CityIcon, coffee: CoffeeIcon, computer: LaptopIcon, cook: ChefHatIcon, cooking: CookingPotIcon, doctor: StethoscopeIcon, dog: DogIcon, dress: DressIcon, drinks: BeerBottleIcon, ear: EarIcon, egg: EggIcon, fish: FishIcon, flower: FlowerTulipIcon,
  football: SoccerBallIcon, guitar: GuitarIcon, hand: HandIcon, lamp: LampIcon, mountains: MountainsIcon, museum: BankIcon, music: MusicNotesIcon, pharmacy: PillIcon, pizza: PizzaIcon, post: EnvelopeIcon, rain: CloudRainIcon, sea: WavesIcon,
  shoes: SneakerIcon, snow: CloudSnowIcon, soup: BowlSteamIcon, sun: SunIcon, swim: PersonSimpleSwimIcon, table: DeskIcon, taxi: TaxiIcon, tea: TeaBagIcon, teacher: ChalkboardTeacherIcon, tooth: ToothIcon, train: TrainIcon, tree: TreeIcon,
  trousers: PantsIcon, tv: TelevisionIcon, walk: PersonSimpleWalkIcon, washer: WashingMachineIcon, water: PintGlassIcon,
};

function Clock({ time }: { time: string }) {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  const hand = (turn: number, length: number, width: number) => {
    const angle = turn * 2 * Math.PI;
    return <line x1={24} y1={24} x2={24 + Math.sin(angle) * length} y2={24 - Math.cos(angle) * length} strokeWidth={width} strokeLinecap="round" />;
  };
  return (
    <svg viewBox="0 0 48 48" className="size-14 sm:size-16" fill="none" stroke="currentColor">
      <circle cx={24} cy={24} r={21} strokeWidth={2.5} />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={24} y1={5.5} x2={24} y2={i % 3 === 0 ? 10 : 8} strokeWidth={i % 3 === 0 ? 2 : 1.25} transform={`rotate(${i * 30} 24 24)`} />)}
      {hand(((hour % 12) + minute / 60) / 12, 10, 3.25)}
      {hand(minute / 60, 15, 2.25)}
    </svg>
  );
}

/** The small pictures of the listening exam. They are decoration for screen readers: the option next to it says what is shown. */
export function Picture({ picture }: { picture: PictureData }) {
  const drawn = (() => {
    switch (picture.kind) {
      case 'icon': {
        const Icon = icons[picture.name];
        return <Icon className="size-14 sm:size-16" weight="light" />;
      }
      case 'clock': return <Clock time={picture.time} />;
      case 'price': return <span className="rounded-md border-2 border-current px-2 py-1.5 text-lg font-bold whitespace-nowrap tabular-nums sm:px-3 sm:text-xl">{picture.amount}</span>;
      case 'date': return (
        <span className="w-16 overflow-hidden rounded-md border-2 border-current text-center sm:w-20">
          <span className="block h-4.5 bg-ink text-[0.8rem] leading-4.5 font-semibold text-bg sm:h-5 sm:text-sm sm:leading-5">{picture.top}</span>
          <span className="block py-0.5 text-xl font-bold tabular-nums sm:py-1 sm:text-2xl">{picture.main}</span>
        </span>
      );
      case 'sign': return <span className="text-center text-lg leading-tight font-bold tabular-nums sm:text-xl">{picture.text}</span>;
    }
  })();
  return <span aria-hidden className="flex h-16 items-center justify-center sm:h-20">{drawn}</span>;
}
