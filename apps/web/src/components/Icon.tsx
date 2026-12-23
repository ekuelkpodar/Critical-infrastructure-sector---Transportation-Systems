import {
  BarChart3, BookA, BookOpen, Bus, Calculator, Circle, ClipboardCheck, Container, Cpu, Database, Factory, FileText, FlaskConical, GitBranch, GraduationCap, HardHat,
  History, Landmark, Layers, LayoutDashboard, Leaf, LifeBuoy, Mail, Map, MessagesSquare, Network, Package, Plane, Scale, Share2, ShieldAlert, ShieldCheck, Ship, Siren,
  TrainFront, TrainTrack, TrendingUp, Truck, Waypoints, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  BarChart3, BookA, BookOpen, Bus, Calculator, ClipboardCheck, Container, Cpu, Database, Factory, FileText, FlaskConical, GitBranch, GraduationCap, HardHat,
  History, Landmark, Layers, LayoutDashboard, Leaf, LifeBuoy, Mail, Map, MessagesSquare, Network, Package, Plane, Scale, Share2, ShieldAlert, ShieldCheck, Ship, Siren,
  TrainFront, TrainTrack, TrendingUp, Truck, Waypoints,
};

export function Icon({ name, size = 16, className }: { name: string; size?: number; className?: string }) {
  const C = ICONS[name] ?? Circle;
  return <C size={size} className={className} aria-hidden />;
}
