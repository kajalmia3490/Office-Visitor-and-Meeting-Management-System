"use client";

import Link from "next/link";
import { LogOut, Settings } from "lucide-react";

import { Button } from "@/app/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/app/components/ui/dropdown-menu";
import { SETTINGS_HREF } from "@/app/lib/navigation";

type TopUserMenuProps = {
  displayName: string;
  roleLabel: string;
  initials: string;
  onLogout: () => void | Promise<void>;
};

export function TopUserMenu({
  displayName,
  roleLabel,
  initials,
  onLogout,
}: TopUserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="top-avatar h-8 w-8 rounded-full border-0 p-0 font-bold text-[11px] shadow-none hover:bg-[#bfdbfe]"
          aria-label="Account menu"
        >
          {initials}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-[var(--text)]">{displayName}</span>
            <span className="text-xs font-normal text-[var(--muted)]">{roleLabel}</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={SETTINGS_HREF} className="cursor-pointer">
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-red-600 focus:text-red-600 dark:text-red-400"
          onSelect={() => void onLogout()}
        >
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}