/**
 * src/utils/icons.jsx
 * ─────────────────────────────────────────────────────────────────
 * Source unique de vérité pour toutes les icônes Lucide de l'app.
 *
 * EXPORTS :
 *   ICONS           — objet { NomPascalCase: LucideComponent }
 *   ICON_MAP        — objet { 'kebab-case': LucideComponent }
 *   getIcon(key, size?, className?)  — renvoie un élément JSX
 *   IconComponent   — wrapper React <IconComponent name="..." size={20} className="..." />
 *
 * USAGE :
 *   import { getIcon, ICON_MAP, ICONS } from '../utils/icons';
 *   getIcon('trending-up', 20, 'text-indigo-500')
 *   const { TrendingUp } = ICONS;
 */

import React from 'react';
import {
  Activity, AlertCircle, AlertTriangle, AlignLeft, AppWindow,
  Archive, ArrowDown, ArrowDownAZ, ArrowDownRight, ArrowLeft,
  ArrowRight, ArrowRightCircle, ArrowRightLeft, ArrowUp, ArrowUpDown,
  ArrowUpRight, Award, Banknote, BarChart2, Battery, BatteryFull,
  BatteryMedium, Bell, Bike, BookOpen, Bookmark, Box, Brain,
  BrainCircuit, Briefcase, Building, Building2, Calendar, CalendarClock,
  CalendarDays, CalendarHeart, CalendarRange, Camera, Car, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  Clock, Cloud, CloudRain, Coffee, Columns2, Compass, Copy, CreditCard, Crosshair,
  Database, Download, DownloadCloud, Droplets, Dumbbell, Edit2, Edit3,
  ExternalLink, Eye, EyeOff, FileText, Film, Filter, FilterX, Flame,
  FlaskConical, Folder, Fuel, Gamepad2, Gift, Globe, GraduationCap,
  Hammer, Handshake, Heart, History, Home, Hotel, Hourglass, Info,
  Key, Keyboard, Landmark, Layers, Layout, LayoutDashboard, LayoutGrid,
  Leaf, Library, Lightbulb, Link, Link2, List, ListTodo, Loader2,
  Lock, Mail, Map, MapPin, Maximize2, MessageSquare, Microscope,
  Minus, Monitor, MonitorSmartphone, Moon, MoreHorizontal, Music,
  Network, Package, Pen, PenLine, PenTool, Pencil, Phone, PieChart,
  Pill, Pin, Plane, Play, Plug, Plus, Printer, Quote, Radio, Receipt,
  RefreshCw, Repeat, RotateCcw, RotateCw, Save, Scale, School,
  ScrollText, Search, Settings, Settings2, Shield, ShieldAlert,
  ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Smartphone,
  Pause, Sofa, Sparkles, Sprout, Star, Stethoscope, Sun, Syringe, Tag,
  Target, Thermometer, Timer, Train, Trash2, TreePine, TrendingDown,
  TrendingUp, Trophy, Truck, Undo, Upload, UploadCloud, User, UserPlus,
  Users, Utensils, Video, Wallet, Wheat, Wind, Wrench, X, Zap,
  ZoomIn, ZoomOut,
  // ── Logistique & Lifestyle ────────────────────────────────────────
  ClipboardList,
  Shirt, Watch, Glasses, Laptop, Headphones, Tv, Refrigerator,
  WashingMachine, Armchair, Bed, Bath,
  // ── Courses & Wishlist ───────────────────────────────────────────
  Share2, GripVertical,
  CookingPot, UtensilsCrossed, Wine, Sandwich, Pizza, IceCream, Milk,
  Puzzle, Ticket, BookMarked, Newspaper, Brush, Guitar, Volleyball,
  Palette, Baby, Blocks, Cat, Dog, Mountain, Tent, Waves, Scissors,
  Gem, Sword, Popcorn, PersonStanding, Footprints, Backpack,
} from 'lucide-react';

/* ── 1. ICONS — accès direct par nom PascalCase ─────────────────── */
export const ICONS = {
  Activity, AlertCircle, AlertTriangle, AlignLeft, AppWindow,
  Archive, ArrowDown, ArrowDownAZ, ArrowDownRight, ArrowLeft,
  ArrowRight, ArrowRightCircle, ArrowRightLeft, ArrowUp, ArrowUpDown,
  ArrowUpRight, Award, Banknote, BarChart2, Battery, BatteryFull,
  BatteryMedium, Bell, Bike, BookOpen, Bookmark, Box, Brain,
  BrainCircuit, Briefcase, Building, Building2, Calendar, CalendarClock,
  CalendarDays, CalendarHeart, CalendarRange, Camera, Car, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  Clock, Cloud, CloudRain, Coffee, Columns2, Compass, Copy, CreditCard, Crosshair,
  Database, Download, DownloadCloud, Droplets, Dumbbell, Edit2, Edit3,
  ExternalLink, Eye, EyeOff, FileText, Film, Filter, FilterX, Flame,
  FlaskConical, Folder, Fuel, Gamepad2, Gift, Globe, GraduationCap,
  Hammer, Handshake, Heart, History, Home, Hotel, Hourglass, Info,
  Key, Keyboard, Landmark, Layers, Layout, LayoutDashboard, LayoutGrid,
  Leaf, Library, Lightbulb, Link, Link2, List, ListTodo, Loader2,
  Lock, Mail, Map, MapPin, Maximize2, MessageSquare, Microscope,
  Minus, Monitor, MonitorSmartphone, Moon, MoreHorizontal, Music,
  Network, Package, Pen, PenLine, PenTool, Pencil, Phone, PieChart,
  Pill, Pin, Plane, Play, Plug, Plus, Printer, Quote, Radio, Receipt,
  RefreshCw, Repeat, RotateCcw, RotateCw, Save, Scale, School,
  ScrollText, Search, Settings, Settings2, Shield, ShieldAlert,
  ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Smartphone,
  Pause, Sofa, Sparkles, Sprout, Star, Stethoscope, Sun, Syringe, Tag,
  Target, Thermometer, Timer, Train, Trash2, TreePine, TrendingDown,
  TrendingUp, Trophy, Truck, Undo, Upload, UploadCloud, User, UserPlus,
  Users, Utensils, Video, Wallet, Wheat, Wind, Wrench, X, Zap,
  ZoomIn, ZoomOut,
  // ── Logistique & Lifestyle ────────────────────────────────────────
  ClipboardList,
  Shirt, Watch, Glasses, Laptop, Headphones, Tv, Refrigerator,
  WashingMachine, Armchair, Bed, Bath,
  // ── Courses & Wishlist ───────────────────────────────────────────
  Share2, GripVertical,
  CookingPot, UtensilsCrossed, Wine, Sandwich, Pizza, IceCream, Milk,
  Puzzle, Ticket, BookMarked, Newspaper, Brush, Guitar, Volleyball,
  Palette, Baby, Blocks, Cat, Dog, Mountain, Tent, Waves, Scissors,
  Gem, Sword, Popcorn, PersonStanding, Footprints, Backpack,
};

/* ── 2. ICON_MAP — clés kebab-case → composant ──────────────────── */
export const ICON_MAP = {
  // Génériques
  'activity':           Activity,
  'alert-circle':       AlertCircle,
  'alert-triangle':     AlertTriangle,
  'archive':            Archive,
  'arrow-left':         ArrowLeft,
  'arrow-right':        ArrowRight,
  'arrow-up':           ArrowUp,
  'arrow-down':         ArrowDown,
  'award':              Award,
  'bar-chart':          BarChart2,
  'bell':               Bell,
  'book-open':          BookOpen,
  'bookmark':           Bookmark,
  'box':                Box,
  'brain':              Brain,
  'brain-circuit':      BrainCircuit,
  'briefcase':          Briefcase,
  'building':           Building,
  'calendar':           Calendar,
  'camera':             Camera,
  'check':              Check,
  'check-circle':       CheckCircle2,
  'clock':              Clock,
  'coffee':             Coffee,
  'compass':            Compass,
  'copy':               Copy,
  'credit-card':        CreditCard,
  'database':           Database,
  'download':           Download,
  'droplets':           Droplets,
  'dumbbell':           Dumbbell,
  'edit':               Edit3,
  'edit-2':             Edit2,
  'eye':                Eye,
  'file-text':          FileText,
  'flame':              Flame,
  'flask':              FlaskConical,
  'folder':             Folder,
  'gift':               Gift,
  'globe':              Globe,
  'hammer':             Hammer,
  'handshake':          Handshake,
  'heart':              Heart,
  'history':            History,
  'home':               Home,
  'hourglass':          Hourglass,
  'info':               Info,
  'key':                Key,
  'landmark':           Landmark,
  'layers':             Layers,
  'leaf':               Leaf,
  'library':            Library,
  'lightbulb':          Lightbulb,
  'bulb':               Lightbulb,  // alias Skills.jsx
  'link':               Link,
  'list':               List,
  'lock':               Lock,
  'mail':               Mail,
  'map-pin':            MapPin,
  'message':            MessageSquare,
  'minus':              Minus,
  'monitor':            Monitor,
  'moon':               Moon,
  'music':              Music,
  'network':            Network,
  'package':            Package,
  'pen':                Pen,
  'pen-tool':           PenTool,
  'phone':              Phone,
  'pie-chart':          PieChart,
  'pill':               Pill,
  'pin':                Pin,
  'plane':              Plane,
  'play':               Play,
  'plus':               Plus,
  'quote':              Quote,
  'repeat':             Repeat,
  'save':               Save,
  'scale':              Scale,
  'school':             School,
  'search':             Search,
  'settings':           Settings,
  'settings-2':         Settings2,
  'shield':             Shield,
  'shield-check':       ShieldCheck,
  'shopping-cart':      ShoppingCart,
  'shopping-bag':       ShoppingBag,
  'smartphone':         Smartphone,
  'sparkles':           Sparkles,
  'star':               Star,
  'stethoscope':        Stethoscope,
  'sun':                Sun,
  'tag':                Tag,
  'target':             Target,
  'timer':              Timer,
  'trash':              Trash2,
  'trending-up':        TrendingUp,
  'trending-down':      TrendingDown,
  'trophy':             Trophy,
  'truck':              Truck,
  'upload':             Upload,
  'user':               User,
  'users':              Users,
  'utensils':           Utensils,
  'video':              Video,
  'wallet':             Wallet,
  'wind':               Wind,
  'wrench':             Wrench,
  'x':                  X,
  'zap':                Zap,
  // Rétrocompat softwareConfig
  'layout':             Layout,
  'gamepad':            Gamepad2,
  // ── Logistique ─────────────────────────────────────────────────────
  'clipboard-list':     ClipboardList,
  // ── Lifestyle & Wishlist ───────────────────────────────────────────
  'shirt':              Shirt,
  'watch':              Watch,
  'glasses':            Glasses,
  'laptop':             Laptop,
  'headphones':         Headphones,
  'tv':                 Tv,
  'refrigerator':       Refrigerator,
  'washing-machine':    WashingMachine,
  'armchair':           Armchair,
  'bed':                Bed,
  'bath':               Bath,
  // ── Courses ────────────────────────────────────────────────────────
  'cooking-pot':        CookingPot,
  'utensils-crossed':   UtensilsCrossed,
  'wine':               Wine,
  'sandwich':           Sandwich,
  'pizza':              Pizza,
  'ice-cream':          IceCream,
  'milk':               Milk,
  'puzzle':             Puzzle,
  'ticket':             Ticket,
  'book-marked':        BookMarked,
  'newspaper':          Newspaper,
  'brush':              Brush,
  'guitar':             Guitar,
  'volleyball':         Volleyball,
  'palette':            Palette,
  'baby':               Baby,
  'blocks':             Blocks,
  'cat':                Cat,
  'dog':                Dog,
  'mountain':           Mountain,
  'tent':               Tent,
  'waves':              Waves,
  'scissors':           Scissors,
  'gem':                Gem,
  'sword':              Sword,
  'popcorn':            Popcorn,
  'person':             PersonStanding,
  'footprints':         Footprints,
  'backpack':           Backpack,
  'share':              Share2,
  'grip':               GripVertical,
};

/* ── 3. getIcon — fonction principale ──────────────────────────────
 *   getIcon('trending-up')              → <TrendingUp size={20} />
 *   getIcon('target', 16, 'text-red-500')
 *   Fallback : Target si clé inconnue + warn en dev
 */
export const getIcon = (key, size = 20, className = '') => {
  const Icon = ICON_MAP[key] ?? ICONS[key] ?? null;
  if (!Icon) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[icons] clé inconnue : "${key}" — fallback Target`);
    }
    return <Target size={size} className={className || undefined} strokeWidth={1.5} />;
  }
  return <Icon size={size} className={className || undefined} strokeWidth={1.5} />;
};

/* ── 4. IconComponent — usage JSX déclaratif ────────────────────────
 *   <IconComponent name="trending-up" size={20} className="text-indigo-500" />
 */
export const IconComponent = ({ name, size = 20, className = '', strokeWidth = 1.5 }) => {
  const Icon = ICON_MAP[name] ?? ICONS[name] ?? Target;
  return <Icon size={size} className={className || undefined} strokeWidth={strokeWidth} />;
};

/* ── 5. ICON_SETS — sous-ensembles thématiques ─────────────────────
 *   Utilisés dans les sélecteurs d'icônes (GoalsCard, Skills, etc.)
 */
export const ICON_SETS = {
  goals: [
    { key: 'target',        label: 'Cible'     },
    { key: 'trending-up',   label: 'Finance'   },
    { key: 'activity',      label: 'Santé'     },
    { key: 'book-open',     label: 'Savoir'    },
    { key: 'trophy',        label: 'Trophée'   },
    { key: 'briefcase',     label: 'Business'  },
    { key: 'heart',         label: 'Bien-être' },
    { key: 'zap',           label: 'Énergie'   },
    { key: 'dumbbell',      label: 'Sport'     },
    { key: 'brain',         label: 'Mental'    },
    { key: 'wallet',        label: 'Argent'    },
    { key: 'globe',         label: 'Voyage'    },
  ],
  skills: [
    { key: 'handshake',     label: 'Social'    },
    { key: 'clock',         label: 'Temps'     },
    { key: 'brain',         label: 'Cognitif'  },
    { key: 'lightbulb',     label: 'Idée'      },
    { key: 'shield-check',  label: 'Maîtrise'  },
    { key: 'briefcase',     label: 'Pro'       },
    { key: 'pen-tool',      label: 'Créatif'   },
    { key: 'dumbbell',      label: 'Physique'  },
  ],
  logistics: [
    { key: 'wrench',           label: 'Maintenance' },
    { key: 'home',             label: 'Domicile'    },
    { key: 'car',              label: 'Véhicule'    },
    { key: 'phone',            label: 'Tech'        },
    { key: 'pill',             label: 'Santé'       },
    { key: 'shopping-cart',    label: 'Achats'      },
    { key: 'calendar',         label: 'Planning'    },
    { key: 'folder',           label: 'Documents'   },
    { key: 'cooking-pot',      label: 'Cuisine'     },
    { key: 'washing-machine',  label: 'Entretien'   },
    { key: 'bed',              label: 'Chambre'     },
  ],
  health: [
    { key: 'dumbbell',      label: 'Muscu'     },
    { key: 'wind',          label: 'Cardio'    },
    { key: 'coffee',        label: 'Repos'     },
    { key: 'flame',         label: 'Intensité' },
    { key: 'droplets',      label: 'Hydrat.'   },
    { key: 'moon',          label: 'Sommeil'   },
  ],
};