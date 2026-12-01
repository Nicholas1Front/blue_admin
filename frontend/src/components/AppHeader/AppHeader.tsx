import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowRightFromBracket,
    faBell,
    faCheckDouble
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";

import { AppLogo } from "../AppLogo/AppLogo";
import { useAuth } from "../../modules/auth/useAuth";
import { useNotificationMutations, useNotifications } from "../../modules/notes/notes.hooks";
import type { NoteNotificationItem } from "../../modules/notes/notes.types";

import "./AppHeader.css";

function formatNotificationDate(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function AppHeader() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [notificationPage, setNotificationPage] = useState(1);
    const [notificationLimit, setNotificationLimit] = useState(6);
    const notificationsQuery = useNotifications({ page: notificationPage, limit: notificationLimit });
    const { markRead, markAllRead } = useNotificationMutations();
    const notifications = notificationsQuery.data?.items ?? [];
    const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
    const notificationPagination = notificationsQuery.data?.pagination;

    function handleLogout() {
        logout();
        navigate("/login");
    }

    async function handleOpenNotification(notification: NoteNotificationItem) {
        if (!notification.isRead) {
            try {
                await markRead.mutateAsync(notification.id);
            } catch {
                // Opening the note should still work if marking it read fails.
            }
        }

        setNotificationsOpen(false);
        navigate(`/notes?noteId=${encodeURIComponent(notification.note.id)}`);
    }

    async function handleMarkAllRead() {
        try {
            await markAllRead.mutateAsync();
        } catch {
            // The query error state remains available if the request fails.
        }
    }

    return (
        <header className="app-header">
            <AppLogo />

            <div className="app-header__actions">
                <span className="app-header__user">
                    <span className="app-header__user-name">{user?.name}</span>
                    <span className="app-header__user-email">{user?.email}</span>
                </span>

                <div
                    className="app-header__notifications"
                    onBlur={event => {
                        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                            setNotificationsOpen(false);
                        }
                    }}
                    onKeyDown={event => {
                        if (event.key === "Escape") setNotificationsOpen(false);
                    }}
                >
                    <button
                        className="app-header__action"
                        type="button"
                        onClick={() => {
                            setNotificationsOpen(value => !value);
                            if (!notificationsOpen) void notificationsQuery.refetch();
                        }}
                        aria-label={unreadCount > 0 ? `Notificações, ${unreadCount} não lidas` : "Notificações"}
                        aria-expanded={notificationsOpen}
                        aria-controls="app-header-notifications-panel"
                        title="Notificações"
                    >
                        <FontAwesomeIcon icon={faBell} />
                        {unreadCount > 0 && (
                            <span className="app-header__notification-badge">
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                        )}
                    </button>

                    {notificationsOpen && (
                        <section
                            className="app-header__notification-panel"
                            id="app-header-notifications-panel"
                            aria-label="Notificações"
                        >
                            <header className="app-header__notification-heading">
                                <div>
                                    <h2>Notificações</h2>
                                    <span>{unreadCount} não lidas</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => void handleMarkAllRead()}
                                    disabled={unreadCount === 0 || markAllRead.isPending}
                                    title="Marcar todas como lidas"
                                    aria-label="Marcar todas como lidas"
                                >
                                    <FontAwesomeIcon icon={faCheckDouble} />
                                </button>
                            </header>

                            {notificationsQuery.isPending && (
                                <p className="app-header__notification-state">Carregando notificações…</p>
                            )}
                            {notificationsQuery.isError && (
                                <div className="app-header__notification-state" role="alert">
                                    <p>Não foi possível carregar as notificações.</p>
                                    <button type="button" onClick={() => void notificationsQuery.refetch()}>
                                        Tentar novamente
                                    </button>
                                </div>
                            )}
                            {!notificationsQuery.isPending && !notificationsQuery.isError && notifications.length === 0 && (
                                <p className="app-header__notification-state">Nenhuma notificação disponível.</p>
                            )}

                            {!notificationsQuery.isPending && !notificationsQuery.isError && notifications.length > 0 && (
                                <div className="app-header__notification-list">
                                    {notifications.map(notification => (
                                        <button
                                            key={notification.id}
                                            className={notification.isRead
                                                ? "app-header__notification-item"
                                                : "app-header__notification-item is-unread"}
                                            type="button"
                                            onClick={() => void handleOpenNotification(notification)}
                                        >
                                            <span className="app-header__notification-item-top">
                                                <strong>{notification.title}</strong>
                                                {!notification.isRead && (
                                                    <span className="app-header__notification-unread">
                                                        <span className="app-header__notification-dot" />
                                                        <span>Não lida</span>
                                                    </span>
                                                )}
                                            </span>
                                            <span className="app-header__notification-message">{notification.message}</span>
                                            <span className="app-header__notification-meta">
                                                {notification.createdBy.name} · {formatNotificationDate(notification.createdAt)}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {!notificationsQuery.isPending && !notificationsQuery.isError && notificationPagination && (
                                <footer className="app-header__notification-footer">
                                    {notificationLimit === 6 && notificationPagination.total > notifications.length && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setNotificationLimit(20);
                                                setNotificationPage(1);
                                            }}
                                        >
                                            Ver todas
                                        </button>
                                    )}
                                    {notificationLimit > 6 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setNotificationLimit(6);
                                                setNotificationPage(1);
                                            }}
                                        >
                                            Ver menos
                                        </button>
                                    )}
                                    {notificationLimit > 6 && notificationPagination.totalPages > 1 && (
                                        <div className="app-header__notification-pagination" aria-label="Paginação das notificações">
                                            <button
                                                type="button"
                                                disabled={notificationPage <= 1}
                                                onClick={() => setNotificationPage(page => page - 1)}
                                                aria-label="Notificações anteriores"
                                            >
                                                Anterior
                                            </button>
                                            <span aria-live="polite">
                                                {notificationPage} / {notificationPagination.totalPages}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={notificationPage >= notificationPagination.totalPages}
                                                onClick={() => setNotificationPage(page => page + 1)}
                                                aria-label="Próximas notificações"
                                            >
                                                Próxima
                                            </button>
                                        </div>
                                    )}
                                </footer>
                            )}
                        </section>
                    )}
                </div>

                <button
                    className="app-header__action app-header__action--logout"
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sair"
                    title="Sair"
                >
                    <FontAwesomeIcon icon={faArrowRightFromBracket} />
                </button>
            </div>
        </header>
    );
}
