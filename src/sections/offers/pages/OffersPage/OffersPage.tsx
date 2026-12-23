import Loader from "../../../shared/components/Loader/Loader";
import {
  FilterParams,
  SectionTypes,
} from "../../../shared/interfaces/interfaces";
import DashboardTable from "../../../shared/components/DashboardTable/DashboardTable";
import PaginationComponent from "../../../shared/components/Pagination/PaginationComponent";
import DashboardCardListMobile from "../../../shared/components/DashboardCardListMobile/DashboardCardListMobile";
import { offersHeaderSections } from "../../utils/offersSections";
import OffersPageStyled from "./OffersPageStyled";
import { useOffersContext } from "sections/offers/OffersContext/useOffersContext";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import SearchBar from "sections/shared/components/SearchBar/SearchBar";
import OffersButton from "sections/offers/components/OffersButton/OffersButton";
import OffersForm from "sections/offers/components/OffersForm/OffersForm";
import ReusableModal from "sections/shared/components/ReusableModal/ReusableModal";
import ExportFilesButton from "sections/shared/components/ExportButton/ExportButton";
import ErrorFeedback from "sections/shared/components/Feedbacks/components/ErrorFeedback/ErrorFeedback";
import {
  setOrDeleteSearchParam,
  toCleanQueryString,
} from "sections/shared/utils/queryParams/queryParams";

const OffersPage = (): React.ReactElement => {
  const {
    getAllOffers,
    offers,
    pagination,
    loading,
    error,
    order,
    createNewOffer,
    exportOffersExcel,
  } = useOffersContext();
  const { page } = useParams();
  const [searchText, setSearchText] = useState<string>("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const searchParam = searchParams.get("search") ?? "";
  const navigateToPageWithParams = (
    pageNumber: number,
    updates: Record<string, string | number | null | undefined>,
  ) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      setOrDeleteSearchParam(params, key, value);
    });
    const queryString = toCleanQueryString(params);
    navigate(
      `/ofertas/page/${pageNumber}${
        queryString.length > 0 ? `?${queryString}` : ""
      }`,
    );
  };

  const handleIsModalOpen = () => {
    setIsModalOpen(true);
  };

  const handleCreateNewOffer = async (offer: FormData) => {
    const res = await createNewOffer(offer);
    if (res.success) {
      setIsModalOpen(false);
      getOffers();
    }
  };

  const handleSearch = (text: string) => {
    navigateToPageWithParams(1, { search: text || null });
  };

  const getOffers = useCallback(() => {
    const filters: FilterParams = { filters: {} };

    if (order.sortTag) {
      filters.order = [{ by: order.sortTag, dir: order.direction }];
    }
    if (searchParam) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (filters as any).filters.search = searchParam;
    }
    getAllOffers(+page!, 10, filters);
  }, [getAllOffers, page, order, searchParam]);

  useEffect(() => {
    setSearchText(searchParam);
  }, [searchParam]);

  const queryKey = searchParams.toString();

  useEffect(() => {
    getOffers();
  }, [getOffers, page, queryKey]);

  return (
    <>
      {loading ? (
        <Loader width="20px" height="20px" />
      ) : (
        <OffersPageStyled>
          <div className="dashboard__searchContainer">
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "20px",
              }}
            >
              <OffersButton
                onClick={handleIsModalOpen}
                text="Crear oferta"
                type="create"
              />
              <ExportFilesButton
                action={() => exportOffersExcel()}
                text="Exportar offers"
              />
            </div>
            <SearchBar
              onReset={() => {
                setSearchText("");
                navigateToPageWithParams(1, { search: null });
              }}
              pageName={SectionTypes.offers}
              pageTypes={SectionTypes.offers}
              searchText={searchText!}
              setSearchText={setSearchText}
              onSearchSubmit={() => {
                handleSearch(searchText);
              }}
            />
          </div>
          {error ? (
            <div role="alert">
              <ErrorFeedback text={error} />
            </div>
          ) : null}
          <DashboardTable
            bodySections={offers}
            headerSections={offersHeaderSections}
            pageName={SectionTypes.offers}
          />
          <div className="dashboard__mobile">
            <div className="dashboard__searchContainer">
              <h3 className="dashboard__title">Ofertas</h3>
            </div>
            <DashboardCardListMobile
              bodySections={offers}
              headerSections={offersHeaderSections}
              pageName={SectionTypes.offers}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-start",
              alignItems: "center",
              width: "100%",
            }}
          >
            <PaginationComponent
              current_page={pagination.current_page}
              last_page={pagination.last_page}
              per_page={pagination.per_page}
              pageName={SectionTypes.offers}
              filterParams={toCleanQueryString(searchParams)}
            />
          </div>
          <ReusableModal
            children={<OffersForm onSubmit={handleCreateNewOffer} />}
            openModal={isModalOpen}
            setIsModalOpen={setIsModalOpen}
            type="offer"
          />
        </OffersPageStyled>
      )}
    </>
  );
};

export default OffersPage;
