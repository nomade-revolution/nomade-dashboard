/* eslint-disable @typescript-eslint/no-explicit-any */
import ReusablePageStyled from "assets/styles/ReusablePageStyled";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import DashboardCardListMobile from "sections/shared/components/DashboardCardListMobile/DashboardCardListMobile";
import DashboardTable from "sections/shared/components/DashboardTable/DashboardTable";
import Loader from "sections/shared/components/Loader/Loader";
import PaginationComponent from "sections/shared/components/Pagination/PaginationComponent";
import SearchBar from "sections/shared/components/SearchBar/SearchBar";
import {
  FilterParams,
  SectionTypes,
} from "sections/shared/interfaces/interfaces";
import { companyTableHeaderSections } from "../../utils/companySections";
import { IoAddCircle } from "react-icons/io5";
import ReusableModal from "sections/shared/components/ReusableModal/ReusableModal";
import CompanyForm from "sections/company/components/CompanyForm/CompanyForm";
import { DEFAULT_COMPANIES_ORDER } from "sections/company/CompanyContext/CompanyContext";
import { useCompanyContext } from "sections/company/CompanyContext/useCompanyContext";
import ExportFilesButton from "sections/shared/components/ExportButton/ExportButton";
import ActionButton from "sections/shared/components/ActionButton/ActionButton";
import theme from "assets/styles/theme";
import {
  setOrDeleteSearchParam,
  toCleanQueryString,
} from "sections/shared/utils/queryParams/queryParams";

function isCompanyCreateSuccess(
  response: unknown,
): response is { success: true } {
  return (
    typeof response === "object" &&
    response !== null &&
    "success" in response &&
    (response as { success?: boolean }).success === true
  );
}

const CompaniesPage = (): React.ReactElement => {
  const [searchText, setSearchText] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { page } = useParams();
  const {
    postCompanyCms,
    getCompaniesPaginated,
    companies,
    pagination,
    loading,
    orderCompanies,
    exportCompaniesExcel,
    getCompaniesStatusBadge,
  } = useCompanyContext();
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
      `/clientes/page/${pageNumber}${
        queryString.length > 0 ? `?${queryString}` : ""
      }`,
    );
  };

  const handleSearch = (text: string) => {
    navigateToPageWithParams(1, { search: text || null });
  };

  const gteCompaniesData = useCallback(() => {
    const filters: FilterParams = {};
    const activeOrder =
      orderCompanies?.sortTag && orderCompanies?.direction
        ? orderCompanies
        : DEFAULT_COMPANIES_ORDER;

    filters.order = [{ by: activeOrder.sortTag, dir: activeOrder.direction }];

    if (searchParam) {
      (filters as any).filters = {};
      (filters as any).filters.search = searchParam;
    }

    getCompaniesPaginated(+page!, 10, filters);
  }, [
    getCompaniesPaginated,
    orderCompanies.direction,
    orderCompanies.sortTag,
    page,
    searchParam,
  ]);

  useEffect(() => {
    setSearchText(searchParam);
  }, [searchParam]);

  const queryKey = searchParams.toString();

  useEffect(() => {
    gteCompaniesData();
    getCompaniesStatusBadge();
  }, [page, gteCompaniesData, getCompaniesStatusBadge, queryKey]);

  const handleCreateCompany = async (companyFormData: FormData) => {
    const response = await postCompanyCms(companyFormData);
    if (isCompanyCreateSuccess(response)) {
      gteCompaniesData();
      getCompaniesStatusBadge();
    }
    return response;
  };

  if (loading) {
    return <Loader width="20px" height="20px" />;
  }

  return (
    <ReusablePageStyled className="dashboard">
      <div className="dashboard__searchContainer">
        <section className="dashboard__btns-section">
          <ActionButton
            color={theme.colors.darkBlue}
            icon={<IoAddCircle className="dashboard__create--icon" />}
            onClick={() => setIsModalOpen(true)}
            text="Crear cliente"
          />
          <ExportFilesButton
            action={() => exportCompaniesExcel()}
            text="Exportar clientes"
          />
        </section>
        <SearchBar
          pageName={SectionTypes.customers}
          pageTypes={SectionTypes.customers}
          searchText={searchText!}
          setSearchText={setSearchText}
          onSearchSubmit={() => handleSearch(searchText)}
          onReset={() => {
            setSearchText("");
            navigateToPageWithParams(1, { search: null });
          }}
        />
      </div>
      <div className="dashboard__table">
        <DashboardTable
          bodySections={companies}
          headerSections={companyTableHeaderSections}
          pageName={SectionTypes.customers}
        />
      </div>
      <div className="dashboard__mobile">
        <h3>Clientes</h3>
        <DashboardCardListMobile
          bodySections={companies}
          headerSections={companyTableHeaderSections}
          pageName={SectionTypes.customers}
        />
      </div>
      <PaginationComponent
        current_page={pagination.current_page}
        last_page={pagination.last_page}
        per_page={pagination.per_page}
        pageName={SectionTypes.customers}
        filterParams={toCleanQueryString(searchParams)}
      />
      <ReusableModal
        children={
          <CompanyForm
            onSubmit={handleCreateCompany}
            setIsOpen={setIsModalOpen}
          />
        }
        openModal={isModalOpen}
        setIsModalOpen={setIsModalOpen}
        type="client"
      />
    </ReusablePageStyled>
  );
};

export default CompaniesPage;
