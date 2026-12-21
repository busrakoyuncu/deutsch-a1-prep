import {
  BankIcon, BedIcon, BeerBottleIcon, BicycleIcon, BirdIcon, BookIcon, BowlSteamIcon, BreadIcon, BusIcon, CakeIcon, CameraIcon, CarIcon, CatIcon, ChairIcon, ChalkboardTeacherIcon, CheeseIcon, ChefHatIcon, CigaretteSlashIcon, CityIcon,
  CloudRainIcon, CloudSnowIcon, DoorIcon, KeyIcon, LightbulbIcon, NewspaperIcon, PenIcon, PhoneIcon, ReceiptIcon, SuitcaseIcon, TicketIcon,
  CoffeeIcon, CookingPotIcon, DeskIcon, DogIcon, DressIcon, EarIcon, EggIcon, EnvelopeIcon, FilmSlateIcon, FishIcon, FlowerTulipIcon, GuitarIcon, HandIcon, HandbagIcon, LampIcon, LaptopIcon, MoneyIcon, MountainsIcon, MusicNotesIcon,
  PantsIcon, PersonSimpleSwimIcon, PersonSimpleWalkIcon, PillIcon, PintGlassIcon, PizzaIcon, SneakerIcon, SoccerBallIcon, StethoscopeIcon, SunIcon, TaxiIcon, TeaBagIcon, TelevisionIcon, ToothIcon, TrainIcon, TreeIcon, WashingMachineIcon, WavesIcon,
  AirplaneIcon, BabyIcon, BackpackIcon, BoatIcon, CalendarBlankIcon, CarrotIcon, CloudIcon, CouchIcon, CreditCardIcon, DeviceMobileIcon, ElevatorIcon, EyeglassesIcon, GiftIcon, HoodieIcon, HospitalIcon, HouseIcon, IceCreamIcon,
  IdentificationCardIcon, MapTrifoldIcon, NotebookIcon, OrangeIcon, OvenIcon, PackageIcon, PencilIcon, PersonSimpleRunIcon, PianoKeysIcon, RadioIcon, ShoppingCartIcon, ShowerIcon, StairsIcon, StampIcon, StorefrontIcon, TennisBallIcon, ThermometerIcon,
  ToiletIcon, TramIcon, TrashIcon, TShirtIcon, UmbrellaIcon, UsersIcon, WatchIcon, WindIcon, WineIcon,
} from '@phosphor-icons/react';
import type { ComponentType } from 'react';
import type { Picture as PictureData, PictureIcon } from '@/content/schema';

/** A fork alone. The icon set only has one with a knife beside it, and a card that asks for the fork must show just that. */
const ForkIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 256 256" className={className} fill="none" stroke="currentColor" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round">
    <path d="M84 32v52a44 44 0 0 0 88 0V32M128 32v200" />
  </svg>
);

const icons: Record<PictureIcon, ComponentType<{ className?: string; weight?: 'light' }>> = {
  bag: HandbagIcon, bank: MoneyIcon, bed: BedIcon, bike: BicycleIcon, bird: BirdIcon, book: BookIcon, bread: BreadIcon, bus: BusIcon, cake: CakeIcon, car: CarIcon, cat: CatIcon, chair: ChairIcon, cheese: CheeseIcon, cinema: FilmSlateIcon,
  city: CityIcon, coffee: CoffeeIcon, computer: LaptopIcon, cook: ChefHatIcon, cooking: CookingPotIcon, doctor: StethoscopeIcon, dog: DogIcon, dress: DressIcon, drinks: BeerBottleIcon, ear: EarIcon, egg: EggIcon, fish: FishIcon, flower: FlowerTulipIcon,
  football: SoccerBallIcon, guitar: GuitarIcon, hand: HandIcon, lamp: LampIcon, mountains: MountainsIcon, museum: BankIcon, music: MusicNotesIcon, pharmacy: PillIcon, pizza: PizzaIcon, post: EnvelopeIcon, rain: CloudRainIcon, sea: WavesIcon,
  shoes: SneakerIcon, snow: CloudSnowIcon, soup: BowlSteamIcon, sun: SunIcon, swim: PersonSimpleSwimIcon, table: DeskIcon, taxi: TaxiIcon, tea: TeaBagIcon, teacher: ChalkboardTeacherIcon, tooth: ToothIcon, train: TrainIcon, tree: TreeIcon,
  trousers: PantsIcon, tv: TelevisionIcon, walk: PersonSimpleWalkIcon, washer: WashingMachineIcon, water: PintGlassIcon,
  bill: ReceiptIcon, camera: CameraIcon, door: DoorIcon, key: KeyIcon, light: LightbulbIcon, newspaper: NewspaperIcon, nosmoking: CigaretteSlashIcon, pen: PenIcon, phone: PhoneIcon, suitcase: SuitcaseIcon, ticket: TicketIcon,
  baby: BabyIcon, backpack: BackpackIcon, calendar: CalendarBlankIcon, card: CreditCardIcon, carrot: CarrotIcon, cart: ShoppingCartIcon, cloud: CloudIcon, family: UsersIcon, fork: ForkIcon, gift: GiftIcon, glasses: EyeglassesIcon,
  hospital: HospitalIcon, house: HouseIcon, icecream: IceCreamIcon, idcard: IdentificationCardIcon, lift: ElevatorIcon, map: MapTrifoldIcon, mobile: DeviceMobileIcon, notebook: NotebookIcon, orange: OrangeIcon, oven: OvenIcon, package: PackageIcon,
  pencil: PencilIcon, piano: PianoKeysIcon, plane: AirplaneIcon, pullover: HoodieIcon, radio: RadioIcon, run: PersonSimpleRunIcon, ship: BoatIcon, shop: StorefrontIcon, shower: ShowerIcon, sofa: CouchIcon, stairs: StairsIcon, stamp: StampIcon,
  tennis: TennisBallIcon, thermometer: ThermometerIcon, toilet: ToiletIcon, tram: TramIcon, trash: TrashIcon, tshirt: TShirtIcon, umbrella: UmbrellaIcon, watch: WatchIcon, wind: WindIcon, wine: WineIcon,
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
