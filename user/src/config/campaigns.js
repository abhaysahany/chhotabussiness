import CompaignOnePage from "../pages/campaigns/CompaignOnePage";
import CompaignTwoPage from "../pages/campaigns/CompaignTwoPage";

/**
 * Campaign Routes Configuration
 *
 * Each campaign can map to its own dedicated page component!
 * For every entry, `/<slug>/:username` is automatically registered:
 *  - Verified registered `:username` -> renders `campaign.component` with `profile`
 *  - Unregistered `:username` -> automatically redirects to `/404`
 */
export const CAMPAIGNS = [
  {
    slug: "compaignone",
    title: "Campaign One",
    badge: "Campaign One",
    description: "Official Partner Campaign Portal",
    component: CompaignOnePage,
  },
  {
    slug: "compaigntwo",
    title: "Campaign Two",
    badge: "Campaign Two",
    description: "Official Partner Campaign Portal",
    component: CompaignTwoPage,
  },
];
