import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
    faArrowRight,
    faBuilding,
    faChartLine,
    faFileInvoiceDollar,
    faNoteSticky,
    faScrewdriverWrench,
    faTruck,
    faUsers
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";

import { AppHeader } from "../../components/AppHeader/AppHeader";
import { useAuth } from "../../modules/auth/useAuth";

import "./Dashboard.css";

interface DashboardAccess {
    title: string;
    description: string;
    category: string;
    path: string;
    icon: IconDefinition;
    iconClass?: string;
}

const accessGroups: Array<{ title: string; description: string; className?: string; items: DashboardAccess[] }> = [
    {
        title: "Operação da oficina",
        description: "Acesse os registros e acompanhe o trabalho diário.",
        items: [
            {
                title: "Clientes e equipamentos",
                description: "Consulte clientes, contatos e equipamentos cadastrados.",
                category: "Cadastros",
                path: "/clients",
                icon: faBuilding
            },
            {
                title: "Serviços",
                description: "Acompanhe atendimentos, atividades e status dos serviços.",
                category: "Operação",
                path: "/services",
                icon: faScrewdriverWrench,
                iconClass: "dashboard-card__icon--services"
            },
            {
                title: "Veículos",
                description: "Consulte veículos, manutenções, ocorrências e hodômetros.",
                category: "Operação",
                path: "/vehicles",
                icon: faTruck
            }
        ]
    },
    {
        title: "Gestão e controle",
        description: "Organize propostas, informações e resultados da empresa.",
        items: [
            {
                title: "Orçamentos",
                description: "Crie e acompanhe propostas comerciais da oficina.",
                category: "Comercial",
                path: "/budgets",
                icon: faFileInvoiceDollar
            },
            {
                title: "Financeiro",
                description: "Acompanhe receitas, despesas, saldo e indicadores.",
                category: "Controle",
                path: "/financial",
                icon: faChartLine,
                iconClass: "dashboard-card__icon--financial"
            },
            {
                title: "Anotações",
                description: "Registre informações, organize por pastas e consulte depois.",
                category: "Organização",
                path: "/notes",
                icon: faNoteSticky
            }
        ]
    },
    {
        title: "Administração",
        description: "Gerencie quem pode acessar o Blue Admin.",
        className: "dashboard-access-group--administration",
        items: [
            {
                title: "Usuários",
                description: "Gerencie os usuários e seus acessos ao sistema.",
                category: "Acesso",
                path: "/users",
                icon: faUsers
            }
        ]
    }
];

export function Dashboard() {
    const navigate = useNavigate();
    const { user } = useAuth();

    return (
        <main className="dashboard-page">
            <title>Painel principal | Blue Admin</title>
            <AppHeader />

            <div className="dashboard-content">
                <header className="dashboard-welcome">
                    <span className="dashboard-welcome__eyebrow">Painel principal</span>
                    <h1>Olá, {user?.name}.</h1>
                    <p>Escolha uma área para continuar seu trabalho no Blue Admin.</p>
                </header>

                <section className="dashboard-access" aria-label="Acessos do sistema">
                    {accessGroups.map(group => (
                        <section className={`dashboard-access-group ${group.className ?? ""}`} key={group.title}>
                            <header className="dashboard-access-group__heading">
                                <h2>{group.title}</h2>
                                <p>{group.description}</p>
                            </header>

                            <div className="dashboard-access-grid">
                                {group.items.map(item => (
                                    <button
                                        className="dashboard-card dashboard-card--action"
                                        type="button"
                                        key={item.path}
                                        onClick={() => navigate(item.path)}
                                    >
                                        <span className={`dashboard-card__icon ${item.iconClass ?? ""}`}>
                                            <FontAwesomeIcon icon={item.icon} />
                                        </span>

                                        <span className="dashboard-card__body">
                                            <span className="dashboard-card__category">{item.category}</span>
                                            <strong>{item.title}</strong>
                                            <span className="dashboard-card__description">{item.description}</span>
                                        </span>

                                        <span className="dashboard-card__arrow" aria-hidden="true">
                                            <FontAwesomeIcon icon={faArrowRight} />
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    ))}
                </section>
            </div>
        </main>
    );
}
