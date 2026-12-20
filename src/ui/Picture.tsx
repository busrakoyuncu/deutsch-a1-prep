import {
  BankIcon, BedIcon, BeerBottleIcon, BicycleIcon, BirdIcon, BookIcon, BowlSteamIcon, BreadIcon, BusIcon, CakeIcon, CameraIcon, CarIcon, CatIcon, ChairIcon, ChalkboardTeacherIcon, CheeseIcon, ChefHatIcon, CigaretteSlashIcon, CityIcon,
  CloudRainIcon, CloudSnowIcon, DoorIcon, KeyIcon, LightbulbIcon, NewspaperIcon, PenIcon, PhoneIcon, ReceiptIcon, SuitcaseIcon, TicketIcon,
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
  bill: ReceiptIcon, camera: CameraIcon, door: DoorIcon, key: KeyIcon, light: LightbulbIcon, newspaper: NewspaperIcon, nosmoking: CigaretteSlashIcon, pen: PenIcon, phone: PhoneIcon, suitcase: SuitcaseIcon, ticket: TicketIcon,
};

function Clock({ time, size }: { time: string; size: string }) {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  const hand = (turn: number, length: number, width: number) => {
    const angle = turn * 2 * Math.PI;
    return <line x1={24} y1={24} x2={24 + Math.sin(angle) * length} y2={24 - Math.cos(angle) * length} strokeWidth={width} strokeLinecap="round" />;
  };
  return (
    <svg viewBox="0 0 48 48" className={size} fill="none" stroke="currentColor">
      <circle cx={24} cy={24} r={21} strokeWidth={2.5} />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={24} y1={5.5} x2={24} y2={i % 3 === 0 ? 10 : 8} strokeWidth={i % 3 === 0 ? 2 : 1.25} transform={`rotate(${i * 30} 24 24)`} />)}
      {hand(((hour % 12) + minute / 60) / 12, 10, 3.25)}
      {hand(minute / 60, 15, 2.25)}
    </svg>
  );
}

/**
 * The small pictures of the listening exam, and with `large` the picture on a request card of the speaking exam.
 * They are decoration for screen readers: the text next to it says what is shown.
 */
export function Picture({ picture, large = false }: { picture: PictureData; large?: boolean }) {
  const size = large ? 'size-24' : 'size-14 md:size-16';
  const drawn = (() => {
    switch (picture.kind) {
      case 'icon': {
        const Icon = icons[picture.name];
        return <Icon className={size} weight="light" />;
      }
      case 'clock': return <Clock time={picture.time} size={size} />;
      case 'price': return <span className="border-2 border-current px-2 py-1.5 text-lg font-semibold whitespace-nowrap tabular-nums md:px-3 md:text-xl">{picture.amount}</span>;
      case 'date': return (
        <span className="w-16 border-2 border-current text-center md:w-20">
          <span className="block h-5 bg-ink text-[0.8125rem] leading-5 font-semibold text-paper">{picture.top}</span>
          <span className="block py-0.5 text-xl font-semibold tabular-nums md:py-1 md:text-2xl">{picture.main}</span>
        </span>
      );
      case 'sign': return <span className="text-center text-lg leading-tight font-semibold tabular-nums md:text-xl">{picture.text}</span>;
    }
  })();
  return <span aria-hidden className={`flex items-center justify-center ${large ? 'h-24' : 'h-16 md:h-20'}`}>{drawn}</span>;
}
