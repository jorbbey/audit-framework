const AuditFramework = artifacts.require("AuditFramework");

module.exports = function (deployer) {
  deployer.deploy(AuditFramework);
};