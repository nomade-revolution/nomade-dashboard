import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { Offer, OfferTypes } from "modules/offers/domain/Offer";
import { OffersContext } from "sections/offers/OffersContext/OffersContext";
import { AuthContext } from "sections/auth/AuthContext/AuthContext";
import { InfluencerContext } from "sections/influencer/InfluencerContext/InfluencerContext";
import { CategoriesContext } from "sections/categories/CategoriesContext/CategoriesContext";
import DashboardContentSections from "./DashboardContentSections";

vi.mock("sections/shared/hooks/useActions/useActions", () => ({
  default: () => ({
    setSocialMediaSelected: vi.fn(),
    setIsSocialMediaModalOpen: vi.fn(),
  }),
}));

const offer = {
  id: 10,
  active: true,
  type: OfferTypes.brand,
  company: "Acme",
  company_id: 1,
  images: [],
} as unknown as Offer;

describe("Given the offer status switch", () => {
  test("When it is toggled, Then modifyOffer is called with FormData that only contains active", async () => {
    const modifyOffer = vi.fn();

    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { type: "Nomade" } } as never}>
          <InfluencerContext.Provider value={{ influencer: {} } as never}>
            <CategoriesContext.Provider
              value={{ setCategoryToDelete: vi.fn() } as never}
            >
              <OffersContext.Provider value={{ modifyOffer } as never}>
                <DashboardContentSections
                  headerSection={{
                    id: 7,
                    name: "Estado",
                    property: "state",
                    sortTag: "state",
                    pageName: "offers",
                  }}
                  section={offer}
                  pageName="ofertas"
                  setIsDialogOpen={vi.fn()}
                  anchorEl={null}
                  setAnchorEl={vi.fn()}
                />
              </OffersContext.Provider>
            </CategoriesContext.Provider>
          </InfluencerContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await userEvent.click(screen.getByRole("checkbox"));

    expect(modifyOffer).toHaveBeenCalledTimes(1);
    const formData = modifyOffer.mock.calls[0][0] as FormData;
    expect([...formData.keys()]).toEqual(["active"]);
    expect(formData.get("active")).toBe("0");
    expect(modifyOffer.mock.calls[0][1]).toBe(10);
  });
});
