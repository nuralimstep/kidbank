import {
  ArrowDown, ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, Award, Backpack,
  Bike, BookOpen, Bot, Calculator, ChartNoAxesColumn, Check, ChevronRight, CircleHelp,
  Coins, Compass, CreditCard, Database, Flag, Gamepad2, Globe, Handshake, Headphones,
  Heart, House, Info, Landmark, Leaf, LifeBuoy, List, LockKeyhole, Mail, Map as MapIcon,
  Menu, Moon, Mountain, Notebook, PiggyBank, Plus, Puzzle, ReceiptText, RotateCcw,
  Scale, Search, Settings, ShieldCheck, ShoppingBag, Shuffle, Sparkles, Star, Sun,
  Telescope, Timer, TreeDeciduous, TrendingUp, Users, Wallet, X,
} from 'lucide-react'
import {useTranslate} from './i18n-react'

const icons = {
  arrowDown: ArrowDown, arrowIn: ArrowDownLeft, back: ArrowLeft, forward: ArrowRight, arrowOut: ArrowUpRight,
  award: Award, backpack: Backpack, bike: Bike, book: BookOpen, bot: Bot, budget: Calculator,
  chart: ChartNoAxesColumn, check: Check, chevron: ChevronRight, help: CircleHelp, coins: Coins,
  compass: Compass, creditCard: CreditCard, data: Database, flag: Flag, game: Gamepad2, globe: Globe,
  handshake: Handshake, headphones: Headphones, heart: Heart, home: House, info: Info,
  bank: Landmark, leaf: Leaf, lifeBuoy: LifeBuoy, history: List, lock: LockKeyhole, mail: Mail,
  map: MapIcon, menu: Menu, moon: Moon, mountain: Mountain, notebook: Notebook, savings: PiggyBank,
  plus: Plus, puzzle: Puzzle, receipt: ReceiptText, reset: RotateCcw, scale: Scale, search: Search,
  settings: Settings, shield: ShieldCheck, shop: ShoppingBag, shuffle: Shuffle, sparkles: Sparkles,
  star: Star, sun: Sun, telescope: Telescope, timer: Timer, tree: TreeDeciduous, trend: TrendingUp,
  users: Users, wallet: Wallet, close: X,
}

export type IconName = keyof typeof icons

export function Icon({name}: {name: IconName}) {
  const Glyph = icons[name]
  return <Glyph className="ui-icon" size={20} strokeWidth={1.8} focusable="false" aria-hidden="true"/>
}

const avatarOptions = {
  compass: 'Compass', mountain: 'Mountain', moon: 'Moon',
  sun: 'Sun', leaf: 'Leaf', telescope: 'Telescope',
} as const satisfies Partial<Record<IconName, string>>

const goalOptions = {
  bike: 'Bicycle', headphones: 'Headphones', backpack: 'Backpack',
  globe: 'Globe', lifeBuoy: 'Life buoy', book: 'Book', star: 'Star',
} as const satisfies Partial<Record<IconName, string>>

// Stored versions of the demo used pictographs as identifiers.
const savedAvatarIcons = new Map<string, keyof typeof avatarOptions>([
  ['🦊', 'compass'], ['🐻', 'mountain'], ['🐼', 'moon'],
  ['🦁', 'sun'], ['🐱', 'leaf'], ['🐸', 'telescope'],
])
const savedGoalIcons = new Map<string, keyof typeof goalOptions>([
  ['🚲', 'bike'], ['🎧', 'headphones'], ['🎒', 'backpack'], ['🌍', 'globe'],
  ['🛟', 'lifeBuoy'], ['📚', 'book'], ['⭐', 'star'],
])

export function avatarIcon(value: string): keyof typeof avatarOptions {
  if (Object.prototype.hasOwnProperty.call(avatarOptions, value)) return value as keyof typeof avatarOptions
  return savedAvatarIcons.get(value) ?? 'compass'
}

export function goalIcon(value: string): keyof typeof goalOptions {
  if (Object.prototype.hasOwnProperty.call(goalOptions, value)) return value as keyof typeof goalOptions
  return savedGoalIcons.get(value) ?? 'star'
}

export function IconPicker({kind, value, onChange}: {
  kind: 'avatar' | 'goal'
  value: string
  onChange: (value: IconName) => void
}) {
  const tr = useTranslate()
  const options = kind === 'avatar' ? avatarOptions : goalOptions
  const selected = kind === 'avatar' ? avatarIcon(value) : goalIcon(value)
  return <fieldset className="icon-picker">
    <legend>{kind === 'avatar' ? tr('Avatar') : tr('Icon')}</legend>
    <div className="choice-row">
      {(Object.entries(options) as [IconName, string][]).map(([name, text]) => {
        const label = tr(text)
        return <button type="button" key={name} title={label} aria-label={label}
          aria-pressed={selected === name} className={selected === name ? 'selected' : ''}
          onClick={() => onChange(name)}>
          <Icon name={name}/>
        </button>
      })}
    </div>
  </fieldset>
}
