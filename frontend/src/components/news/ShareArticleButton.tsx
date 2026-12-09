"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ShareArticleButton({ title }: { title: string }) {
  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Article link copied to clipboard.");
    } catch {
      toast.info("Copy the URL from your browser address bar to share.");
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleShare}>
      <Share2 className="h-4 w-4" />
      <span>Share Bulletin</span>
    </Button>
  );
}
