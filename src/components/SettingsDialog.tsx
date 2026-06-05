import { useState } from "react";
import { KeyRound, Settings } from "lucide-react";
import { toast } from "sonner";
import { SiCloudflare, SiGithub } from "@icons-pack/react-simple-icons";

import { useSettings } from "@/context/SettingsContext";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SettingsDialog() {
  const { settings, updateSettings } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [token, setToken] = useState(settings.token ?? "");
  const [backend, setBackend] = useState(settings.backend);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button aria-label="Settings" size="icon" variant="outline">
          <Settings />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setIsOpen(false);
            updateSettings({ token: token.trim(), backend });
            toast("Settings saved in browser localStorage");
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit settings</DialogTitle>
            <DialogDescription>
              Make changes to your settings here. Click save when you're done.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            <Label htmlFor="token">Backend</Label>
            <Select
              value={backend}
              onValueChange={(value: typeof backend) => setBackend(value)}
            >
              <SelectTrigger className="w-auto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="github">
                    <SiGithub color="default" className="dark:invert" /> GitHub
                    API
                  </SelectItem>
                  <SelectItem value="proxy">
                    <SiCloudflare color="default" /> GitHub API Proxy
                    (Experimental, No Token)
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {backend === "github" && (
            <div className="grid gap-3">
              <Label htmlFor="token">GitHub Token</Label>
              <div className="flex gap-1">
                <Input
                  id="token"
                  name="token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="github_pat_..."
                />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href="https://github.com/settings/tokens"
                      target="_blank"
                    >
                      <Button type="button" variant="outline" size="icon">
                        <KeyRound />
                      </Button>
                    </a>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Go to GitHub</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          )}

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit">Save changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
