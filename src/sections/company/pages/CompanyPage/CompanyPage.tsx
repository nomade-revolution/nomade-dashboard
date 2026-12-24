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
import ReusableSelect from "sections/shared/components/ReusableSelect/ReusableSelect";
import { FaFilter } from "react-icons/fa6";
import { LuFilter } from "react-icons/lu";
import { IoMdClose } from "react-icons/io";
import {
  companyPlanFilterOptions,
  companyStatusFilterOptions,
  isCompanyPlanFilter,
  isCompanyStatusFilter,
} from "sections/company/utils/companyFilters";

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
  const [isOpenFilters, setIsOpenFilters] = useState<boolean>(false);
  const [hasLoadedOnce, setHasLoadedOnce] = useState<boolean>(false);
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
  const planParam = searchParams.get("plan") ?? "";
  const statusParam = searchParams.get("status") ?? "";
  const plan = isCompanyPlanFilter(planParam) ? planParam : "";
  const status = isCompanyStatusFilter(statusParam) ? statusParam : "";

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

    const requestFilters: Record<string, unknown> = {};
    if (searchParam) {
      requestFilters.search = searchParam;
    }
    if (plan) {
      requestFilters.plans = [plan];
    }
    if (status) {
      requestFilters.statuses = [status];
    }
    if (Object.keys(requestFilters).length > 0) {
      (filters as any).filters = requestFilters;
    }

    getCompaniesPaginated(+page!, 10, filters);
  }, [getCompaniesPaginated, orderCompanies, page, searchParam, plan, status]);

  useEffect(() => {
    setSearchText(searchParam);
  }, [searchParam]);

  const queryKey = searchParams.toString();

  useEffect(() => {
    gteCompaniesData();
    getCompaniesStatusBadge();
  }, [page, gteCompaniesData, getCompaniesStatusBadge, queryKey]);

  useEffect(() => {
    if (!loading) {
      setHasLoadedOnce(true);
    }
  }, [loading]);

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

  const hasActiveFilters = Boolean(searchParam || plan || status);
  const showEmptyFilterMessage =
    hasLoadedOnce && hasActiveFilters && companies.length === 0;

  return (
    <ReusablePageStyled className="dashboard clients-page">
      <div className="dashboard__filtersContainer">
        <section className="dashboard__btns-section">
          <ActionButton
            color={theme.colors.darkBlue}
            icon={<IoAddCircle className="dashboard__create--icon" />}
            onClick={() => setIsModalOpen(true)}
            text="Crear cliente"
          />
          <ActionButton
            icon={<FaFilter />}
            color={theme.colors.darkBlue}
            text="Filtros"
            onClick={() => setIsOpenFilters(!isOpenFilters)}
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
      {isOpenFilters && (
        <section className="dashboard__selectsContainer">
          <div className="dashboard__select">
            <ReusableSelect
              label="Filtrar por plan"
              options={companyPlanFilterOptions}
              setValue={(value) => {
                navigateToPageWithParams(1, { plan: value || null });
              }}
              value={plan}
            />
          </div>
          <div className="dashboard__select">
            <ReusableSelect
              label="Filtrar por status"
              options={companyStatusFilterOptions}
              setValue={(value) => {
                navigateToPageWithParams(1, { status: value || null });
              }}
              value={status}
            />
          </div>
        </section>
      )}
      <div className="dashboard__filters filters">
        {plan && (
          <div className="filters__filter">
            <LuFilter />
            <span>Plan: {plan}</span>
            <button
              type="button"
              aria-label="Quitar filtro de plan"
              onClick={() => navigateToPageWithParams(1, { plan: null })}
            >
              <IoMdClose size={20} color="#fff" />
            </button>
          </div>
        )}
        {status && (
          <div className="filters__filter">
            <LuFilter />
            <span>Status: {status}</span>
            <button
              type="button"
              aria-label="Quitar filtro de status"
              onClick={() => navigateToPageWithParams(1, { status: null })}
            >
              <IoMdClose size={20} color="#fff" />
            </button>
          </div>
        )}
      </div>
      {showEmptyFilterMessage && (
        <p className="dashboard__empty">
          No hay clientes que coincidan con los filtros aplicados
        </p>
      )}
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
