import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "styled-components";
import { vi } from "vitest";
import theme from "assets/styles/theme";
import { FullOffer, OfferTypes } from "modules/offers/domain/Offer";
import { OfferImageItem } from "modules/offers/domain/OfferImage";
import { CityContext } from "sections/city/CityContext/CityContext";
import { CompanyContext } from "sections/company/CompanyContext/CompanyContext";
import { CountryContext } from "sections/country/CountryContext/CountryContext";
import { OffersContext } from "sections/offers/OffersContext/OffersContext";
import OffersForm from "./OffersForm";

vi.mock("sections/shared/components/CustomFileInput/CustomFileInput", () => ({
  default: ({
    onImageItemsChange,
  }: {
    onImageItemsChange?: (items: OfferImageItem[]) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onImageItemsChange?.([
          {
            clientId: "new_photo",
            url: "blob:photo",
            isNew: true,
          },
        ])
      }
    >
      Añadir foto
    </button>
  ),
}));

vi.mock("../OffersScheduling/OffersScheduling", () => ({
  default: () => null,
}));

const inactiveOffer = {
  id: 10,
  active: false,
  type: OfferTypes.brand,
  company: "Acme",
  company_id: 1,
  description: "Cena para dos",
  conditions: "Reservar",
  in_exchange: "Publicacion",
  offer_categories: [{ id: 6, name: "Moda" }],
  images: [{ id: 3, url: "/storage/offer.jpg", alt: "" }],
  location_type: "App\\Models\\Country",
  location_id: 1,
  offerable_type: "App\\Models\\OfferableBrand",
  advance_notice_time: 0,
  favorite: false,
  calendar: [],
  addresses: [],
  user_id: 1,
  limitDate: "",
} as unknown as FullOffer;

const renderForm = (
  onSubmit: (offer: FormData, id?: number) => void,
  offer?: FullOffer,
) =>
  render(
    <ThemeProvider theme={theme}>
      <CountryContext.Provider
        value={
          {
            countries: [],
            getAllCountries: vi.fn(),
          } as never
        }
      >
        <CityContext.Provider
          value={
            {
              cities: [],
              getAllCities: vi.fn(),
            } as never
          }
        >
          <CompanyContext.Provider
            value={
              {
                companies: [],
                getCompaniesWithParams: vi.fn(),
                getCompany: vi.fn().mockResolvedValue({
                  data: { id: 1, company: "Acme" },
                }),
              } as never
            }
          >
            <OffersContext.Provider
              value={
                {
                  isSuccess: false,
                  error: null,
                  getOfferCategories: vi.fn().mockResolvedValue([]),
                } as never
              }
            >
              <OffersForm offer={offer} onSubmit={onSubmit} />
            </OffersContext.Provider>
          </CompanyContext.Provider>
        </CityContext.Provider>
      </CountryContext.Provider>
    </ThemeProvider>,
  );

const fillRequiredFields = async () => {
  await userEvent.type(screen.getByLabelText("Nombre del laboratorio"), "Cena");
  await userEvent.type(screen.getByLabelText("Alias"), "Reservar");
  await userEvent.type(screen.getByLabelText("Correo electrónico"), "Post");
};

describe("Given the OffersForm", () => {
  test("When editing an inactive offer, Then FormData sends active false", async () => {
    const onSubmit = vi.fn();
    renderForm(onSubmit, inactiveOffer);

    await userEvent.click(
      screen.getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });

    const formData = onSubmit.mock.calls[0][0] as FormData;
    expect(formData.get("active")).toBe("false");
  });

  test("When creating an offer, Then FormData sends active true", async () => {
    const onSubmit = vi.fn();
    renderForm(onSubmit);

    await fillRequiredFields();
    await userEvent.click(screen.getByRole("button", { name: "Añadir foto" }));
    await userEvent.click(screen.getByRole("button", { name: "Crear oferta" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });

    const formData = onSubmit.mock.calls[0][0] as FormData;
    expect(formData.get("active")).toBe("true");
  });

  test("When saving without photos, Then the warning is shown and onSubmit is not called", async () => {
    const onSubmit = vi.fn();
    renderForm(onSubmit);

    await fillRequiredFields();
    await userEvent.click(screen.getByRole("button", { name: "Crear oferta" }));

    expect(
      await screen.findByText("La oferta debe tener al menos una foto."),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
