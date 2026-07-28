import React from 'react';
import { Drawer, Button, Menu } from 'antd';
import { Link } from 'react-router-dom';
import { withRouter } from 'react-router-dom';
import i18next from 'i18next';

class DespachoSidebar extends React.Component {
    state = {
        visible: false,
    };

    showDrawer = () => this.setState({ visible: true });
    onClose = () => this.setState({ visible: false });

    service_image_err = (ev) => {
        ev.target.src = require('../../assets/images/default_user_image_rectangle.png');
    };

    logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        window.location.href = '/';
    };

    render() {
        const user = this.props.userInfo || {};
        const initials = (user.name || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

        return (
            <React.Fragment>
                <div className="align-self-center cursorPointer" onClick={this.showDrawer} style={{ marginLeft: 12 }}>
                    {user.user_image
                        ? <img className="profile-sm imgBg" src={user.user_image} onError={this.service_image_err} height={40} alt="" style={{ borderRadius: '50%' }} />
                        : (
                            <div style={{
                                width: 40, height: 40, borderRadius: '50%',
                                background: '#0A214D', color: '#C09B4B',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontWeight: 'bold', fontSize: '0.9rem',
                            }}>
                                {initials}
                            </div>
                        )
                    }
                </div>

                <Drawer
                    destroyOnClose={true}
                    maskStyle={{ opacity: 0.1, transition: 'unset', animation: 'none' }}
                    className="profileRightSideBar"
                    closable={false}
                    onClose={this.onClose}
                    visible={this.state.visible}
                >
                    <div className="contents">
                        <div className="border-bottom">
                            <div className="row mx-0 px-4 p-3">
                                <div className="col-8 pl-0">
                                    <div className="text-truncate userNameHere">{user.name}</div>
                                    <p className="my-1 font-sm text-truncate">{user.email}</p>
                                    <span className="lexone-status-badge lexone-status-active" style={{ fontSize: '0.7rem' }}>
                                        {i18next.t('LexOne Role Despacho')}
                                    </span>
                                </div>
                                <div className="col-4 pr-0 text-right">
                                    {user.user_image
                                        ? <img className="profile-sm imgBg" src={user.user_image} onError={this.service_image_err} height={40} alt="" style={{ borderRadius: '50%' }} />
                                        : (
                                            <div style={{
                                                width: 40, height: 40, borderRadius: '50%',
                                                background: '#0A214D', color: '#C09B4B',
                                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                                fontWeight: 'bold',
                                            }}>
                                                {initials}
                                            </div>
                                        )
                                    }
                                </div>
                            </div>
                        </div>

                        <div className="sideBarMenu">
                            <Menu mode="inline">
                                <Menu.Item key="1" onClick={this.onClose}>
                                    <Link to="/despacho/dashboard">
                                        <span className="fM">{i18next.t('LexOne Lawyer Roster')}</span>
                                    </Link>
                                </Menu.Item>
                                <Menu.Item key="2" onClick={this.onClose}>
                                    <Link to="/despacho/subscription">
                                        <span className="fM">{i18next.t('Subscription')}</span>
                                    </Link>
                                </Menu.Item>
                                <Menu.Item key="3" onClick={this.onClose}>
                                    <Link to="/despacho/payments">
                                        <span className="fM">{i18next.t('Payments')}</span>
                                    </Link>
                                </Menu.Item>
                                <Menu.Item key="4" onClick={this.onClose}>
                                    <Link to="/despacho/settings">
                                        <span className="fM">{i18next.t('Settings')}</span>
                                    </Link>
                                </Menu.Item>
                                <Menu.Item key="5" onClick={this.onClose}>
                                    <Link to="/contactus/help">
                                        <span className="fM">{i18next.t('Help')}</span>
                                    </Link>
                                </Menu.Item>
                            </Menu>
                        </div>

                        <div className="logoutBtn px-4 mb-4 mt-3">
                            <Button onClick={this.logout} className="PrimaryBtn lg" block>{i18next.t('Logout')}</Button>
                        </div>
                    </div>
                </Drawer>
            </React.Fragment>
        );
    }
}

export default withRouter(DespachoSidebar);
